import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { updateQuizRequest } from "../api/quizApi";
import type { QuizQuestion } from "../types/Quiz";
import { showToast } from "@/lib/toast";

const errorMessage = (error: Error) => {
    if (isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (Array.isArray(message)) return message.join(", ");
        if (typeof message === "string") return message;
    }
    return error.message;
};

export const useUpdateQuiz = (quizId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ["update_quiz", quizId],
        mutationFn: (questions: QuizQuestion[]) => updateQuizRequest({ quizId, questions }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["get_quiz_data", quizId] });
            queryClient.invalidateQueries({ queryKey: ["get_quiz_list"] });
        },
        onError: (error) => {
            showToast(errorMessage(error) || "Error occurred", "error");
        },
    });
};
