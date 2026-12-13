// Testy jednostkowe nie korzystają z .env ani prawdziwych usług: Supabase jest mockowany,
// ale config/supabase.ts tworzy klienta przy imporcie, więc potrzebuje jakichkolwiek wartości.
process.env.SUPABASE_URL ??= 'http://localhost:54321';
process.env.SUPABASE_SERVICE_KEY ??= 'test-service-key';
process.env.SUPABASE_JWT_KEY ??= 'test-jwt-secret';
process.env.OPENAI_API_KEY ??= 'sk-test';
process.env.PDF_SERVICE_URL ??= 'http://localhost:8000';
