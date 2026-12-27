"""Bezpieczne pobieranie pliku PDF z URL-a podanego w requeście (ochrona przed SSRF).

- tylko https (http tylko dla hostów jawnie wpisanych w ALLOWED_FILE_HOSTS, np. lokalne Supabase),
- jeśli ustawiono ALLOWED_FILE_HOSTS (lista po przecinku), host musi być na liście,
- host spoza allowlisty musi rozwiązywać się wyłącznie na publiczne adresy IP
  (blokuje localhost, sieci prywatne, link-local, w tym 169.254.169.254 – metadane EC2),
- bez przekierowań, z timeoutem i limitem rozmiaru,
- połączenie idzie na adres IP sprawdzony w walidacji (bez drugiego zapytania DNS), więc
  DNS rebinding (publiczny IP przy sprawdzeniu, wewnętrzny przy pobraniu) nie przejdzie.
  Certyfikat TLS jest nadal weryfikowany dla nazwy hosta (SNI + sprawdzenie nazwy).

Docelowo (AWS) pdf-service ma dostawać klucz S3 zamiast URL-a i pobierać plik przez swoją rolę IAM.
"""
import ipaddress
import os
import socket
from urllib.parse import urlparse

import requests
import urllib3

ALLOWED_FILE_HOSTS = {
    h.strip().lower() for h in os.getenv("ALLOWED_FILE_HOSTS", "").split(",") if h.strip()
}
MAX_PDF_BYTES = int(os.getenv("MAX_PDF_BYTES", str(20 * 1024 * 1024)))
TIMEOUT = (5, 30)  # connect, read [s]


class FileFetchError(ValueError):
    pass


def _resolve_public_ip(host: str, port: int) -> str | None:
    """Jeden adres do połączenia, o ile WSZYSTKIE adresy hosta są publiczne; inaczej None."""
    try:
        infos = socket.getaddrinfo(host, port, proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        return None
    addresses = [info[4][0] for info in infos]
    if not addresses or not all(ipaddress.ip_address(a).is_global for a in addresses):
        return None
    return addresses[0]


def validate_file_url(url: str) -> str | None:
    """Waliduje URL. Zwraca sprawdzony publiczny IP, na który trzeba się połączyć,
    albo None dla hosta z ALLOWED_FILE_HOSTS (zaufany, łączymy się normalnie)."""
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if not host:
        raise FileFetchError("Invalid fileUrl")

    explicitly_allowed = host in ALLOWED_FILE_HOSTS
    if ALLOWED_FILE_HOSTS and not explicitly_allowed:
        raise FileFetchError("fileUrl host is not allowed")

    if parsed.scheme != "https" and not (explicitly_allowed and parsed.scheme == "http"):
        raise FileFetchError("fileUrl must use https")

    if explicitly_allowed:
        return None

    port = parsed.port or 443
    ip = _resolve_public_ip(host, port)
    if ip is None:
        raise FileFetchError("fileUrl host is not allowed")
    return ip


def _read_limited(chunks) -> bytes:
    data, size = [], 0
    for chunk in chunks:
        size += len(chunk)
        if size > MAX_PDF_BYTES:
            raise FileFetchError("File is too large")
        data.append(chunk)
    return b"".join(data)


def _download_pinned(url: str, ip: str) -> bytes:
    """HTTPS na konkretny IP; Host, SNI i weryfikacja certyfikatu dla nazwy z URL-a."""
    parsed = urlparse(url)
    host = parsed.hostname
    port = parsed.port or 443
    path = parsed.path or "/"
    if parsed.query:
        path += "?" + parsed.query

    pool = urllib3.HTTPSConnectionPool(
        ip,
        port=port,
        server_hostname=host,  # SNI
        assert_hostname=host,  # certyfikat musi pasować do nazwy, nie do IP
        cert_reqs="CERT_REQUIRED",
        timeout=urllib3.Timeout(connect=TIMEOUT[0], read=TIMEOUT[1]),
        retries=False,
    )
    try:
        r = pool.urlopen(
            "GET",
            path,
            headers={"Host": parsed.netloc.rsplit("@", 1)[-1]},
            redirect=False,
            preload_content=False,
        )
        try:
            if 300 <= r.status < 400:
                raise FileFetchError("Redirects are not allowed")
            if r.status >= 400:
                raise requests.HTTPError(f"{r.status} error while downloading file")
            return _read_limited(r.stream(64 * 1024))
        finally:
            r.release_conn()
    finally:
        pool.close()


def download_pdf(url: str) -> bytes:
    """Synchroniczne – wołać przez run_in_threadpool, żeby nie blokować event loopa."""
    pinned_ip = validate_file_url(url)
    if pinned_ip is not None:
        return _download_pinned(url, pinned_ip)

    # Host z ALLOWED_FILE_HOSTS (np. lokalne Supabase po http)
    with requests.get(url, timeout=TIMEOUT, allow_redirects=False, stream=True) as r:
        if r.is_redirect:
            raise FileFetchError("Redirects are not allowed")
        r.raise_for_status()
        return _read_limited(r.iter_content(chunk_size=64 * 1024))
