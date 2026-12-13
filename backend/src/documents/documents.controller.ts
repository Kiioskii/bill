import {
  Get,
  Post,
  Controller,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Query,
  Body,
  Patch,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { Document } from './documents.entity';
import { SupabaseJwtGuard } from 'src/auth/supabase-jwt.guard';
import { CreateDocumentDto } from './dto/create-document-dto';
import { EditDocumentDto } from './dto/edit-document-dto';
import {
  ExtractDataQueryDto,
  GetDocumentQueryDto,
  ListByCategoryQueryDto,
} from './dto/document-query.dto';
import { User } from 'src/auth/auth.decorator';
import { documentUploadOptions } from './upload.config';

@UseGuards(SupabaseJwtGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', documentUploadOptions))
  async uploadReport(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: CreateDocumentDto,
    @User('sub') userId: string,
  ) {
    if (!file) throw new BadRequestException('File is required');

    return this.documentsService.uploadFile({
      name: body.name,
      categoryId: body.categoryId,
      file,
      userId,
    });
  }

  @Get('getById')
  async getDocument(
    @User('sub') userId: string,
    @Query() { fileId }: GetDocumentQueryDto,
  ): Promise<string> {
    const url = await this.documentsService.getDocumentById(userId, fileId);
    if (!url) throw new NotFoundException('Document not found');

    return url;
  }

  @Get('extractData')
  async extractData(
    @Query() { fileId, documentId }: ExtractDataQueryDto,
    @User('sub') userId: string,
  ) {
    return this.documentsService.extractDataFromDocument(
      userId,
      fileId,
      documentId,
    );
  }

  @Get('listByCategory')
  async listDocuments(
    @User('sub') userId: string,
    @Query() query: ListByCategoryQueryDto,
  ): Promise<Document[]> {
    return this.documentsService.getDocumentListByCategory(
      userId,
      query.categoryId,
      query.index ?? query.cursor ?? 0,
      query.limit ?? 10,
    );
  }

  @Patch('edit')
  async editDocument(
    @User('sub') userId: string,
    @Body() dto: EditDocumentDto,
  ) {
    return this.documentsService.editDocument({ userId, ...dto });
  }
}
