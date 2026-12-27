export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';

export interface ListQuizResponse {
  id: string;
  title: string;
  description: string;
  questions_count: number;
  difficulty: Difficulty;
  color: string | null;
  icon: string | null;
  quiz_progress: { answered_count: number | null }[];
  isFavorite: boolean;
  completed: boolean;
}
