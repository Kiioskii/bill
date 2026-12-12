import { existsSync } from 'fs';

// Musi być importowany jako pierwszy w main.ts: część modułów (np. config/supabase.ts)
// czyta process.env już przy imporcie, zanim ConfigModule się zainicjalizuje.
// Plik .env jest opcjonalny (wygoda przy lokalnym dev); w kontenerze/K8s
// konfiguracja przychodzi wyłącznie ze zmiennych środowiskowych.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const REQUIRED_ENV = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'SUPABASE_JWT_KEY',
  'OPENAI_API_KEY',
  'PDF_SERVICE_URL',
] as const;

const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(
    `Brak wymaganych zmiennych środowiskowych: ${missing.join(', ')}. ` +
      'Ustaw je w środowisku albo w pliku backend/.env.',
  );
  process.exit(1);
}
