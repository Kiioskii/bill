import api from "@/api/api";
import type { CreateQuizPayload, QuizAnswer, QuizData, QuizListItem, QuizQuestion } from "../types/Quiz";

export const createQuiz = async (data: CreateQuizPayload) => {
    const response = await api.post("quizzes/create", data);
    return response.data;
};

export const listQuiz = async (): Promise<QuizListItem[]> => {
    const response = await api.get("quizzes/list");
    return response.data;
};

export const toggleFavoriteRequest = async (data: { quizId: string; isFavorite: boolean }) => {
    const response = await api.post("quizzes/toggleFavorite", data);
    return response.data;
};

export const getQuizDataRequest = async (quizId: string): Promise<QuizData> => {
    const response = await api.get("quizzes/getQuizData", {
        params: { quizId },
    });
    return response.data;
};

export const makeQuizProgressRequest = async (data: { quizId: string; progress: number }) => {
    const { quizId, progress } = data;
    const response = await api.get("quizzes/makeProgress", {
        params: { quizId, progress },
    });
    return response.data;
};

export const setFavoriteQuestion = async (data: { quizId: string; question: number }) => {
    const { quizId, question } = data;
    const response = await api.get("quizzes/setFavoriteQuestion", {
        params: { quizId, question },
    });
    return response.data;
};

export const unsetFavoriteQuestion = async (data: { quizId: string; question: number }) => {
    const { quizId, question } = data;
    const response = await api.get("quizzes/unsetFavoriteQuestion", {
        params: { quizId, question },
    });
    return response.data;
};

export const saveQuizResult = async (data: { quizId: string; answers: QuizAnswer[] }) => {
    const response = await api.post("quizzes/saveResult", data);
    return response.data;
};

// PATCH /quizzes/:id: nadpisuje pytania quizu (edytor)
export const updateQuizRequest = async (data: { quizId: string; questions: QuizQuestion[] }) => {
    const { quizId, questions } = data;
    const response = await api.patch(`quizzes/${encodeURIComponent(quizId)}`, { questions });
    return response.data;
};
