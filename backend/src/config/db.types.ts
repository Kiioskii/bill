import type { Difficulty } from 'src/quizzes/dto/list-quiz-response';

// Typy wierszy tabel, z których korzysta backend.
// Klient Supabase jest tworzony bez wygenerowanego typu bazy, więc wyniki zapytań to `any`;
// rzutujemy je na te typy w serwisach. Przy migracji na RDS posłużą jako typy repozytoriów.

export interface CategoryRow {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  created_at?: string;
}

export interface DocumentRow {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  filename: string;
  file_id: string;
  created_at: string;
}

export interface QuizAnswerOption {
  text: string;
  correct: boolean;
}

export interface QuizQuestion {
  question: string;
  answers: QuizAnswerOption[];
}

/** Jeden wpis w quizzes.data: pytania wygenerowane z jednego fragmentu pliku. */
export interface QuizChunk {
  quiz?: QuizQuestion[];
}

export interface QuizListRow {
  id: string;
  title: string;
  description: string;
  questions_count: number;
  color: string | null;
  icon: string | null;
  difficulty: Difficulty;
  quiz_progress: { answered_count: number | null }[];
}

export interface QuizDataRow {
  title: string;
  data: QuizChunk[] | null;
  icon: string | null;
  color: string | null;
  questions_count: number;
  quiz_progress: { answered_count: number | null }[];
  favorite_questions: { question: number }[];
}

/** Odpowiedź pdf-service (POST /extract/). */
export interface ExtractedReport {
  from: string;
  to: string;
  data: unknown;
}
