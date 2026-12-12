import { useMutation } from "@tanstack/react-query";
import { showToast } from "@/lib/toast";
import { saveQuizResult } from "../api/quizApi";

export const useSaveQuizResult = () => {
  //   const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["save_quiz_result"],
    mutationFn: (data: Parameters<typeof saveQuizResult>[0]) =>
      saveQuizResult(data),
    onError: (error) => {
      console.log("error", error);
      showToast(error.message || "Error occurred", "error");
    },
  });
};
