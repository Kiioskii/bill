import { useCategoryList } from "../hooks/useCategoryList";
import { useState } from "react";
import { ClipLoader } from "react-spinners";
import Dialog from "@/components/dialog";
import CreateFileComponent from "@/features/documents/components/CreateFileComponent";
import CategoryRow from "./CategoryRow";
import { Button } from "@/components/ui/button";
import CreateCategory from "./CreateCategoryComponent";
import CreateQuizComponent from "@/features/quizzes/components/CreateQuizComponent";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { displayCreatePanel } from "@/features/quizzes/models/quizzesSlice";

const CategoryList = () => {
  const dispatch = useAppDispatch();
  const openCreateQuiz = useAppSelector((state) => state.quizzes.isOpen);

  const [addCategory, setAddCategory] = useState<boolean>(false);
  // id kategorii, do której dodajemy plik (null = dialog zamknięty)
  const [openNewFileDialog, setOpenNewFileDialog] = useState<string | null>(
    null
  );
  const { data, isPending } = useCategoryList();

  if (isPending)
    return (
      <div className="w-full h-full flex  justify-center align-middle">
        <ClipLoader
          loading={isPending}
          size={50}
          aria-label="Loading Spinner"
          data-testid="loader"
        />
      </div>
    );

  return (
    <div className="w-full h-full  gap-5 flex flex-col">
      <div className="w-full flex justify-between">
        <Button
          variant={"outline"}
          onClick={() => {
            setAddCategory(true);
          }}
        >
          Add category
        </Button>
      </div>
      <div className="w-full h-fit flex flex-col justify-center items-center gap-2">
        {Array.isArray(data) ? (
          data?.map((item) => (
            <CategoryRow
              key={item.id}
              item={item}
              addNewDocumentHandler={setOpenNewFileDialog}
            />
          ))
        ) : (
          <p className="text-gray-400">Brak danych</p>
        )}
      </div>

      {addCategory && (
        <Dialog title={"Add category"} toggleOpen={setAddCategory}>
          <CreateCategory toggleOpen={setAddCategory} />
        </Dialog>
      )}

      {openCreateQuiz && (
        <Dialog
          title={"Create quiz"}
          toggleOpen={(isOpen: boolean) => dispatch(displayCreatePanel(isOpen))}
        >
          <CreateQuizComponent />
        </Dialog>
      )}

      {openNewFileDialog && (
        <Dialog
          title={"Add new file"}
          toggleOpen={() => setOpenNewFileDialog(null)}
        >
          <CreateFileComponent
            categoryId={openNewFileDialog}
            closeHandle={() => setOpenNewFileDialog(null)}
          />
        </Dialog>
      )}
    </div>
  );
};

export default CategoryList;
