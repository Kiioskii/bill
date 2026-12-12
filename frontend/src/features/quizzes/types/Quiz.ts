export type Difficulty = "beginner" | "easy" | "medium" | "hard" | "expert";

export type CreateQuizPayload = {
    title: string;
    fileIds: string[];
    difficulty: Difficulty;
    description: string;
    questionsCount: string;
    color: string | null;
    icon: string | null;
};

export type ListQuizData = {
    id: string;
    title: string;
    color: string | null;
    description: string;
    difficulty: Difficulty;
    icon: string | null;
    favorite_quizzes: { user_id: string }[];
    questions_count: number;
};


// GET /quizzes/list
export type QuizListItem = {
    id: string;
    title: string;
    description: string;
    difficulty: Difficulty;
    color: string | null;
    icon: string | null;
    questions_count: number;
    quiz_progress: { answered_count: number | string | null }[];
    isFavorite: boolean;
    completed: boolean;
};

export type QuizAnswerOption = {
    text: string;
    correct: boolean;
};

export type QuizQuestion = {
    question: string;
    answers: QuizAnswerOption[];
    isFavorite?: boolean;
};

// GET /quizzes/getQuizData
export type QuizData = {
    title: string;
    icon: string | null;
    color: string | null;
    questions_count: number;
    questions: QuizQuestion[];
    progress?: number;
};

export type AnswerStatus = "correct" | "incorrect" | "skipped";

// Odpowiedź użytkownika zapisywana w trakcie quizu (POST /quizzes/saveResult)
export type QuizAnswer = {
    question: string;
    status: AnswerStatus;
    isFavorite: boolean;
};
