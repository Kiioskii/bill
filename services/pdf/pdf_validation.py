import pymupdf


class InvalidPdf(ValueError):
    """Plik nie jest poprawnym PDF-em (inny format, uszkodzony, zaszyfrowany, bez stron) -> 422."""


# Specyfikacja PDF dopuszcza nagłówek %PDF- w pierwszych 1024 bajtach
_HEADER = b"%PDF-"
_HEADER_WINDOW = 1024


def validate_pdf(pdf_bytes: bytes) -> None:
    """Sprawdza plik przed parsowaniem, żeby zły plik dawał 422, a nie 500 z parsera."""
    if not pdf_bytes:
        raise InvalidPdf("File is empty")

    if _HEADER not in pdf_bytes[:_HEADER_WINDOW]:
        raise InvalidPdf("File is not a PDF")

    try:
        with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
            if doc.needs_pass:
                raise InvalidPdf("PDF is password-protected")
            if doc.page_count == 0:
                raise InvalidPdf("PDF has no pages")
    except InvalidPdf:
        raise
    except Exception as e:
        # pymupdf.FileDataError i pokrewne: uszkodzony plik z poprawnym nagłówkiem
        raise InvalidPdf("PDF is damaged or cannot be read") from e
