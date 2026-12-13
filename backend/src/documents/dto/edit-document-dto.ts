import { IsString, IsNotEmpty, IsIn, MaxLength } from 'class-validator';
import { IsDbId } from 'src/common/validation';

// Allowlista edytowalnych kolumn: user_id, file_id itd. nie mogą być zmieniane z API
export const EDITABLE_DOCUMENT_COLUMNS = ['name', 'category_id'] as const;
export type EditableDocumentColumn = (typeof EDITABLE_DOCUMENT_COLUMNS)[number];

export class EditDocumentDto {
  @IsDbId()
  documentId: string;

  @IsIn(EDITABLE_DOCUMENT_COLUMNS)
  column: EditableDocumentColumn;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  value: string;
}
