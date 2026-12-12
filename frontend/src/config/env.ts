// Konfiguracja frontendu z zmiennych VITE_* (wstrzykiwanych przy buildzie / w `vite dev`).
// Nie rzucamy wyjątku przy imporcie: main.tsx sprawdza `missingEnv`
// i zamiast białego ekranu pokazuje czytelny komunikat.

const REQUIRED = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"] as const;

export const missingEnv: string[] = REQUIRED.filter(
  (name) => !import.meta.env[name]
);

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? "",
  // Domyślnie lokalny backend; na S3/CloudFront ustaw VITE_API_URL=/api
  apiUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000/",
};
