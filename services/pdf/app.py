from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware
from banks.ING_extract import ING_extract, NoTransactionsFound
from file_fetch import FileFetchError, download_pdf

app = FastAPI(title="PDF Data Extractor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # lub ["*"] na testy
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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

    try:
        return await parser(pdf_bytes)
    except NoTransactionsFound as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        print(e)
        raise HTTPException(status_code=500, detail="Extract PDF error")
