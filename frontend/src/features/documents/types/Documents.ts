export type UUID = string;

export type Document = {
  id: UUID;
  category_id: UUID | null;
  title: string;
  description?: string;
  status?: string;
  priority?: number;
};

// Element listy z GET /documents/listByCategory (backend zwraca tablicę, bez kursora)
export type DocumentListItem = {
  id: UUID;
  userId: UUID;
  name: string;
  filename: string;
  fileId: string;
  createdAt: string;
};

export type DocumentPage = DocumentListItem[];

export type CreateDocumentPayload = {
  name: string;
  categoryId: string;
  file: File;
};

export type EditDocumentData = {
  documentId: string;
  column: string;
  value: string;
};
