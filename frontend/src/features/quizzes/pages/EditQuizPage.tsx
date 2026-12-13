import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useGetQuizData } from "../hooks/useGetQuizData";
import { Button } from "@/components/ui/button";
import { FaPlus, FaRegStar, FaStar } from "react-icons/fa6";
import { FaTrashCan } from "react-icons/fa6";
import { v4 as uuidv4 } from "uuid";
import QuestionTab from "../components/edit/QuestionTab";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AnswerOptionItem } from "../components/edit/AnswerOptionItem";
import type { QuizQuestion } from "../types/Quiz";
import { useUpdateQuiz } from "../hooks/useUpdateQuiz";
import { showToast } from "@/lib/toast";

const MIN_ANSWERS = 2;
const MAX_ANSWERS = 10;
const MAX_QUESTIONS = 200;

const toEditorState = (questions: QuizQuestion[]) =>
    questions.reduce<Record<string, QuizQuestion>>((acc, item) => {
        acc[uuidv4()] = item;
        return acc;
    }, {});

const EditQuizPage = () => {
    const { quizId, lng } = useParams<{ quizId: string; lng: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation("quizzes");
    const { data, error, isLoading } = useGetQuizData(quizId!);
    const { mutate: updateQuiz, isPending: isSaving } = useUpdateQuiz(quizId!);

    const [allData, setAllData] = useState<Record<string, QuizQuestion>>({});
    const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
    // Stan edytora ładujemy z serwera tylko raz: odświeżenie danych po zapisie nie może kasować zaznaczenia ani niezapisanych zmian
    const initialized = useRef(false);

    const resetFromServer = useCallback((questions: QuizQuestion[]) => {
        const byId = toEditorState(questions);
        setAllData(byId);
        // Wybierz pierwsze pytanie po jego uid (wcześniej brany był indeks "0", który nie jest kluczem)
        setSelectedQuestion(Object.keys(byId)[0] ?? null);
    }, []);

    useEffect(() => {
        if (data?.questions && !initialized.current) {
            initialized.current = true;
            resetFromServer(data.questions);
        }
    }, [data, resetFromServer]);

    if (isLoading) return <p>Ładowanie...</p>;
    if (error) return <p>Błąd: {String(error)}</p>;

    const handleSelectQuestion = (id: string) => {
        setSelectedQuestion(id);
    };

    const handleToggleFavorite = () => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                isFavorite: !prev[selectedQuestion].isFavorite,
            },
        }));
    };

    const handleToggleCorrect = (number: number) => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                answers: prev[selectedQuestion].answers.map((opt, index) => ({
                    ...opt,
                    correct: index === number,
                })),
            },
        }));
    };

    const onQuestionChange = (text: string) => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                question: text,
            },
        }));
    };

    const handleAddQuestion = () => {
        const uid = uuidv4();

        const answers = Array.from({ length: 4 }, () => ({
            text: "",
            correct: false,
        }));
        setAllData((prev) => ({
            ...prev,
            [uid]: {
                question: "",
                answers,
                isFavorite: false,
            },
        }));
        setSelectedQuestion(uid);
    };

    const handleAddOption = () => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                answers: [...prev[selectedQuestion].answers, { text: "", correct: false }],
            },
        }));
    };

    const handleTextChange = (number: number, newText: string) => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                answers: prev[selectedQuestion].answers.map((opt, index) =>
                    index === number ? { ...opt, text: newText } : opt
                ),
            },
        }));
    };

    const handleDeleteAnswer = (number: number) => {
        if (!selectedQuestion) return;
        setAllData((prev) => ({
            ...prev,
            [selectedQuestion]: {
                ...prev[selectedQuestion],
                answers: prev[selectedQuestion].answers.filter((_, index) => index !== number),
            },
        }));
    };

    const handleDeleteQuestion = () => {
        if (!selectedQuestion) return;
        const updated = { ...allData };
        delete updated[selectedQuestion]; // usuwa pytanie o podanym ID
        setAllData(updated);
        setSelectedQuestion(Object.keys(updated)[0] ?? null);
    };

    // Te same reguły co UpdateQuizDto w backendzie + sensowne minimum treści.
    // Zwraca uid pierwszego błędnego pytania i komunikat, żeby od razu je pokazać.
    const validate = (): { id?: string; message: string } | null => {
        const entries = Object.entries(allData);
        if (entries.length === 0) return { message: t("edit.errors.no_questions") };
        if (entries.length > MAX_QUESTIONS) return { message: t("edit.errors.too_many_questions", { max: MAX_QUESTIONS }) };

        for (const [index, [id, q]] of entries.entries()) {
            const n = index + 1;
            if (!q.question.trim()) return { id, message: t("edit.errors.empty_question", { n }) };
            if (q.answers.length < MIN_ANSWERS || q.answers.length > MAX_ANSWERS)
                return { id, message: t("edit.errors.answers_count", { n, min: MIN_ANSWERS, max: MAX_ANSWERS }) };
            if (q.answers.some((a) => !a.text.trim())) return { id, message: t("edit.errors.empty_answer", { n }) };
            if (!q.answers.some((a) => a.correct)) return { id, message: t("edit.errors.no_correct", { n }) };
        }
        return null;
    };

    const handleSave = (andContinue: boolean) => {
        const problem = validate();
        if (problem) {
            if (problem.id) setSelectedQuestion(problem.id);
            showToast(problem.message, "error");
            return;
        }

        const questions: QuizQuestion[] = Object.values(allData).map((q) => ({
            question: q.question.trim(),
            answers: q.answers.map((a) => ({ text: a.text.trim(), correct: a.correct })),
            isFavorite: Boolean(q.isFavorite),
        }));

        updateQuiz(questions, {
            onSuccess: () => {
                showToast(t("edit.saved"), "success");
                if (andContinue) navigate(`/${lng}/quizzes`);
            },
        });
    };

    const handleDiscard = () => {
        if (data?.questions) resetFromServer(data.questions);
    };

    const selected = selectedQuestion ? allData[selectedQuestion] : null;
    const selectedNumber = selectedQuestion ? Object.keys(allData).indexOf(selectedQuestion) + 1 : 0;

    return (
        <div className="flex flex-col w-full ">
            <div className="w-full flex flex-row gap-5">
                {/* QUESTIONS SECTION */}
                <div className="w-1/4 bg-white border rounded-md p-5 flex flex-col max-h-screen">
                    <div className="flex flex-row items-center justify-between  mb-5">
                        <p className="text-md font-semibold">Questions</p>
                        <Button variant={"default"} onClick={handleAddQuestion}>
                            <FaPlus />
                            Add
                        </Button>
                    </div>
                    <div className="flex flex-col gap-3  overflow-y-scroll">
                        {Object.entries(allData).map(([id, questionData]) => (
                            <QuestionTab
                                isSelected={id === selectedQuestion}
                                key={id}
                                data={questionData}
                                number={id}
                                handleSelectQuestion={handleSelectQuestion}
                            />
                        ))}
                    </div>
                </div>
                {/* OPTIONS SECTION */}
                <div className="w-3/4 bg-white border rounded-md flex flex-col p-5 gap-5">
                    {selected && (
                        <>
                            <div className="w-full flex flex-row items-center justify-between">
                                <p className="text-xl font-semibold">
                                    {t("edit.question")} {selectedNumber}
                                </p>
                                <div className="flex flex-row items-center gap-5">
                                    <div
                                        onClick={handleToggleFavorite}
                                        className={cn(
                                            "h-10 w-10 rounded-full flex justify-center items-center text-gray-400 cursor-pointer",
                                            selected.isFavorite && "text-yellow-400"
                                        )}
                                    >
                                        {selected.isFavorite ? <FaStar size={20} /> : <FaRegStar size={20} />}
                                    </div>
                                    <div
                                        onClick={handleDeleteQuestion}
                                        className={cn(
                                            "h-10 w-10 rounded-full flex justify-center items-center text-gray-400 cursor-pointer hover:text-red-700"
                                        )}
                                    >
                                        <FaTrashCan size={20} />
                                    </div>
                                </div>
                            </div>
                            <div className="w-full flex flex-col">
                                <p className="text-sm text-gray-700 font-semibold mb-2">Question Text</p>
                                <textarea
                                    value={selected.question}
                                    onChange={(e) => onQuestionChange(e.target.value)}
                                    className="border rounded-md p-3 h-30 resize-none"
                                />
                            </div>
                            <div className="w-full flex flex-col">
                                <div className="w-full flex flex-row justify-between items-center">
                                    <p className="text-sm text-gray-700 font-semibold mb-2">Answer Options</p>
                                    <Button variant={"defaultLine"} onClick={handleAddOption}>
                                        <FaPlus />
                                        Add Option
                                    </Button>
                                </div>
                                <div className="space-y-3">
                                    {selected.answers.map((option, index) => (
                                        <AnswerOptionItem
                                            key={index}
                                            option={option}
                                            onToggleCorrect={() => handleToggleCorrect(index)}
                                            onTextChange={(text) => handleTextChange(index, text)}
                                            onDelete={() => handleDeleteAnswer(index)}
                                        />
                                    ))}
                                </div>
                            </div>
                            <div className="w-full flex flex-col">
                                <p className="text-sm text-gray-700 font-semibold mb-2">Explanation (Optional)</p>
                                <textarea className="border rounded-md p-3 h-30 resize-none" />
                            </div>
                        </>
                    )}
                </div>
            </div>
            <div className="w-full flex flex-row justify-between items-center mt-5">
                <Button variant={"ghost"} onClick={handleDiscard} disabled={isSaving}>
                    {t("edit.discard")}
                </Button>
                <div className="flex flex-row items-center gap-5">
                    <Button variant={"outline"} onClick={() => handleSave(false)} disabled={isSaving}>
                        {isSaving ? t("edit.saving") : t("edit.save_draft")}
                    </Button>
                    <Button variant={"default"} onClick={() => handleSave(true)} disabled={isSaving}>
                        {t("edit.save_continue")}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default EditQuizPage;
