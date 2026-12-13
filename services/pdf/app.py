import os
from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import pandas as pd
from banks.ING_extract import ING_extract, NoTransactionsFound
from file_fetch import FileFetchError, download_pdf
from pdf_validation import InvalidPdf, validate_pdf

# Usługa wewnętrzna: woła ją tylko backend (bez przeglądarki), więc bez CORS.
# Dokumentacja OpenAPI tylko po jawnym włączeniu (ENABLE_DOCS=1), domyślnie wyłączona.
_docs = os.getenv("ENABLE_DOCS") == "1"
app = FastAPI(
    title="PDF Data Extractor",
    version="1.0.0",
    docs_url="/docs" if _docs else None,
    redoc_url=None,
    openapi_url="/openapi.json" if _docs else None,
)

# Parsery wyciągów; nowy bank = nowy wpis
BANK_PARSERS = {
    "ING": ING_extract,
}

class PdfUrlRequest(BaseModel):
    fileUrl: str
    bank: str

# Probe'y Kubernetesa. Nie sprawdzają storage – awaria zależności nie powinna
# wyłączać z ruchu wszystkich podów naraz.
@app.get('/healthz')
def healthz():
    return {"status": "ok"}

@app.get('/readyz')
def readyz():
    return {"status": "ready", "banks": list(BANK_PARSERS)}

@app.post('/extract/')
async def extract_data_from_pdf(req: PdfUrlRequest):
    file_url = req.fileUrl
    parser = BANK_PARSERS.get(req.bank)
    # Sprawdzamy bank przed pobraniem pliku (wcześniej nieobsługiwany bank -> 200 z null)
    if parser is None:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported bank. Supported: {', '.join(BANK_PARSERS)}",
        )

    try:
        pdf_bytes = await run_in_threadpool(download_pdf, file_url)
    except FileFetchError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(e)
        raise HTTPException(status_code=502, detail="Could not download file")

    # Plik, który nie jest PDF-em (albo jest uszkodzony/zaszyfrowany), to błąd danych wejściowych:
    # 422 zamiast 500 z parsera ("Failed to open stream")
    try:
        await run_in_threadpool(validate_pdf, pdf_bytes)
    except InvalidPdf as e:
        raise HTTPException(status_code=422, detail=str(e))

    try:
        return await parser(pdf_bytes)
    except (NoTransactionsFound, InvalidPdf) as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        print(e)
        raise HTTPException(status_code=500, detail="Extract PDF error")
