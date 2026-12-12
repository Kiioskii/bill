# CLAUDE.md

Bill: aplikacja do zarządzania dokumentami (PDF/DOCX) z kategoriami, generowaniem quizów przez OpenAI i ekstrakcją danych z wyciągów bankowych. Projekt portfolio DevOps: aplikacja jest **w trakcie migracji z Supabase na AWS**.

## Struktura

| Katalog | Stack | Port |
|---|---|---|
| `backend/` | NestJS 11, TypeScript, Jest | 3000 |
| `frontend/` | React 19, Vite 7, Tailwind 4, shadcn/ui, Redux Toolkit, TanStack Query, i18next | 5173 |
| `services/pdf/` | Python 3.11, FastAPI, pdfplumber/pandas (parsery banków w `banks/`) | 8000 |

- Backend: moduł na domenę w `backend/src/<domena>/` (`documents`, `categories`, `quizzes`, `files`, `text`, `agent`), każdy z `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.spec.ts`. Auth: `src/auth/supabase-jwt.guard.ts`. Klient Supabase: `src/config/supabase.ts`. Importy używają aliasu `src/...`.
- Frontend: feature-based w `frontend/src/features/<feature>/` (`api`, `components`, `hooks`, `model`, `pages`, `types`). Wspólne komponenty shadcn w `src/components/ui/`, routing w `src/routes/`, store w `src/app/`. Alias `@/` → `src/`.
- Pozostałe repo projektu:
  - [`bill-infrastructure`](https://github.com/Kiioskii/bill-infrastructure): Terraform (VPC, EKS, RDS, S3, Cognito, SQS…)
  - [`bill-gitops`](https://github.com/Kiioskii/bill-gitops): Helm charty i aplikacje ArgoCD

## Komendy

Backend (`cd backend`):
```bash
npm install
npm run dev          # nest start --watch, WYMAGA pliku backend/.env
npm start            # bez watch, też wymaga .env
npm run build        # nest build -> dist/
npm run start:prod   # node dist/main
npm test             # jest (unit); npm run test:e2e dla e2e
npm run lint         # eslint --fix
npm run format       # prettier
```
Uwaga: skrypt `start:dev` **nie istnieje** (a `backend/Dockerfile` go wywołuje). Zmienne `.env`: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_JWT_KEY`, `OPENAI_API_KEY`, `PDF_SERVICE_URL`.

Frontend (`cd frontend`):
```bash
npm install
npm run dev          # vite
npm run build        # tsc -b && vite build
npm run lint
```
Zmienne: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (bez nich biały ekran). URL API jest zahardkodowany w `src/api/api.tsx`.

pdf-service (`cd services/pdf`):
```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

Całość: `docker compose up --build` z katalogu głównego.

**Stan na dziś:** aplikacja nie startuje „z pudełka” (Dockerfile'e, brakujące zależności, błędy TS, testy jest nie rozwiązują aliasu `src/`). Zanim uznasz, że coś „nie działa przez twoją zmianę”, sprawdź listę znanych problemów w Notion (niżej).

## Konwencje

- TypeScript wszędzie; prettier: single quotes, trailing commas (backend ma dwa configi: `.prettierrc` i `prettier.config.js`).
- Nowy endpoint backendu: w module domeny, za `@UseGuards` z guardem auth, zawsze filtruj dane po `userId` zalogowanego użytkownika. DTO jako klasy z `class-validator`.
- Rzucaj wyjątki HTTP Nest (`NotFoundException`, `BadRequestException`), nie `new Error()`.
- Frontend: nowy kod w odpowiednim `features/<feature>/`, zapytania do API przez TanStack Query (hooki w `hooks/`), teksty UI przez i18next (`pl`/`en`, trasy mają prefiks `/:lng`).
- Nie commituj `.env` ani sekretów. Konfiguracja tylko przez zmienne środowiskowe (w docelowej wersji: Secrets Manager / External Secrets na EKS).
- Linux jest case-sensitive: importy muszą zgadzać się z wielkością liter nazw plików (macOS tego nie wyłapie).

## Kierunek: migracja na AWS

Docelowa architektura:
- **Supabase Postgres → RDS (PostgreSQL)**, **Supabase Storage → S3** (presigned URL), **Supabase Auth → Cognito** (weryfikacja JWT np. `aws-jwt-verify`).
- Uruchamianie na **EKS**, wdrożenia przez **ArgoCD + Helm** (`bill-gitops`), infrastruktura w **Terraform** (`bill-infrastructure`).
- Ciężkie operacje (ekstrakcja PDF, generowanie quizu) jako **worker czytający z SQS**, skalowany przez **KEDA**.
- Frontend jako statyczny build na S3 + CloudFront.
- Pody: health checki (`/healthz`, `/readyz`), zapis tylko do `/tmp`, brak pobierania plików z internetu w runtime.

Pisząc nowy kod, nie pogłębiaj zależności od Supabase: odczyt/zapis danych, plików i auth trzymaj za serwisami, które da się podmienić na RDS/S3/Cognito.

Szczegóły i aktualny plan są w Notion (nie kopiuj ich tutaj):
- [AWS Project](https://app.notion.com/p/434794f8b82980e7b2d4ec7f50326ae9): plan migracji i etapy
- [Bill fix](https://app.notion.com/p/434794f8b82981c69817f42eaf03fad0): wyniki testu aplikacji i lista błędów z priorytetami (P0–P3)
