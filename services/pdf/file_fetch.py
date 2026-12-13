"""Bezpieczne pobieranie pliku PDF z URL-a podanego w requeście (ochrona przed SSRF).

- tylko https (http tylko dla hostów jawnie wpisanych w ALLOWED_FILE_HOSTS, np. lokalne Supabase),
- jeśli ustawiono ALLOWED_FILE_HOSTS (lista po przecinku), host musi być na liście,
- host spoza allowlisty musi rozwiązywać się wyłącznie na publiczne adresy IP
  (blokuje localhost, sieci prywatne, link-local, w tym 169.254.169.254 – metadane EC2),
- bez przekierowań, z timeoutem i limitem rozmiaru.

Docelowo (AWS) pdf-service ma dostawać klucz S3 zamiast URL-a i pobierać plik przez swoją rolę IAM.
"""
import ipaddress
import os
import socket
from urllib.parse import urlparse

import requests

ALLOWED_FILE_HOSTS = {
    h.strip().lower() for h in os.getenv("ALLOWED_FILE_HOSTS", "").split(",") if h.strip()
}
MAX_PDF_BYTES = int(os.getenv("MAX_PDF_BYTES", str(20 * 1024 * 1024)))
TIMEOUT = (5, 30)  # connect, read [s]


class FileFetchError(ValueError):
    pass


def _resolves_to_public_ips(host: str, port: int) -> bool:
    try:
        infos = socket.getaddrinfo(host, port, proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        return False
    addresses = {info[4][0] for info in infos}
    return bool(addresses) and all(ipaddress.ip_address(a).is_global for a in addresses)


def validate_file_url(url: str) -> None:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if not host:
        raise FileFetchError("Invalid fileUrl")

    explicitly_allowed = host in ALLOWED_FILE_HOSTS
    if ALLOWED_FILE_HOSTS and not explicitly_allowed:
        raise FileFetchError("fileUrl host is not allowed")

    if parsed.scheme != "https" and not (explicitly_allowed and parsed.scheme == "http"):
        raise FileFetchError("fileUrl must use https")

    if not explicitly_allowed:
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        if not _resolves_to_public_ips(host, port):
            raise FileFetchError("fileUrl host is not allowed")


def download_pdf(url: str) -> bytes:
    """Synchroniczne – wołać przez run_in_threadpool, żeby nie blokować event loopa."""
    validate_file_url(url)

    with requests.get(url, timeout=TIMEOUT, allow_redirects=False, stream=True) as r:
        if r.is_redirect:
            raise FileFetchError("Redirects are not allowed")
        r.raise_for_status()

        chunks, size = [], 0
        for chunk in r.iter_content(chunk_size=64 * 1024):
            size += len(chunk)
            if size > MAX_PDF_BYTES:
                raise FileFetchError("File is too large")
            chunks.append(chunk)
    return b"".join(chunks)
