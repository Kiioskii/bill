export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export type NewCategory = Omit<Category, "id">;
