import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { IsDbId } from 'src/common/validation';

export class GetDocumentQueryDto {
  @IsUUID('4')
  fileId: string;
}

export class ExtractDataQueryDto {
  @IsUUID('4')
  fileId: string;

  @IsDbId()
  documentId: string;
}

export class ListByCategoryQueryDto {
  @IsDbId()
  categoryId: string;

  // Numer strony; frontend wysyła go jako `cursor`, starsze wywołania jako `index`
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  index?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cursor?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
