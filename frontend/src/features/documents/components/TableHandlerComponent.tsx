import CategoryList from "@/features/categories/components/CategoryList";

// Wcześniej tu był podgląd i ekstrakcja dokumentu (useDocumentById /
// useExtractDocumentData) podpięte do nieużywanego DocumentTable – patrz historia git.
const TableHandlerComponent = () => {
  return (
    <div className="w-full max-h-full">
      <CategoryList />
    </div>
  );
};

export default TableHandlerComponent;
