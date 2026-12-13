import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { IsDbId } from 'src/common/validation';

export class CreateDocumentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsDbId()
  categoryId: string;
}
