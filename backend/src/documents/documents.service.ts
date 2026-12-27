import {
  BadGatewayException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { supabase } from '../config/supabase';
import { Document } from './documents.entity';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { EditableDocumentColumn } from './dto/edit-document-dto';
import type { DocumentRow, ExtractedReport } from 'src/config/db.types';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  /**
   * Uploads a file to Supabase storage and inserts its metadata into the documents table.
   *
   * @param file - The file object received from Multer middleware.
   * @param userId - The ID of the user uploading the file.
   * @returns The inserted document metadata from the database.
   * @throws Error if the file upload or database insertion fails.
   */
  async uploadFile(params: {
    name: string;
    categoryId: string;
    file: Express.Multer.File;
    userId: string;
  }): Promise<DocumentRow> {
    const uniqueId = uuidv4();
    const { name, categoryId, file, userId } = params;

    // Dokument można przypiąć tylko do własnej kategorii (sprawdzane przed zapisem pliku do storage)
    await this.assertCategoryOwner(userId, categoryId);

    const { error } = await supabase.storage
      .from('documents')
      .upload(`${userId}/${uniqueId}`, file.buffer, {
        contentType: file.mimetype,
      });

    if (error) {
      this.logger.error('Supabase upload failed', error);
      throw new Error('File upload error');
    }

    const { data: insertedDocument, error: insertError } = await supabase
      .from('documents')
      .insert([
        {
          name,
          category_id: categoryId,
          filename: file.originalname,
          file_id: uniqueId,
          user_id: userId,
        },
      ])
      .select()
      .single<DocumentRow>();

    if (insertError) {
      this.logger.error('Supabase DB insert failed', insertError);
      throw new Error('Saving report to DB failed');
    }

    return insertedDocument;
  }

  /**
   * Retrieves a signed URL for a document stored in Supabase Storage by its file ID and user ID.
   *
   * @param userId - The ID of the user who owns the document.
   * @param fileId - The ID of the document file to retrieve.
   * @returns A promise that resolves to the signed URL for accessing the document.
   * @throws Throws an error if the document cannot be found or if Supabase fetch fails.
   */
  async getDocumentById(userId: string, fileId: string) {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(`${userId}/${fileId}`, 300);

    if (error || !data) {
      this.logger.error('Supabase signed URL failed', error);
      throw new NotFoundException('Document not found');
    }

    return data.signedUrl;
  }

  async extractDataFromDocument(
    userId: string,
    fileId: string,
    documentId: string,
  ) {
    // Dokument musi należeć do użytkownika i wskazywać na ten plik,
    // inaczej można by dopisać report_data do cudzego dokumentu
    const { data: document } = await supabase
      .from('documents')
      .select('id')
      .eq('id', documentId)
      .eq('user_id', userId)
      .eq('file_id', fileId)
      .maybeSingle();
    if (!document) throw new NotFoundException('Document not found');

    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(`${userId}/${fileId}`, 300);

    if (error || !data) {
      this.logger.error('Supabase signed URL failed', error);
      throw new NotFoundException('File not found');
    }

    const PDF_SERVICE_URL = process.env.PDF_SERVICE_URL!;
    let reportData: ExtractedReport;
    try {
      const response = await axios.post<ExtractedReport>(
        `${PDF_SERVICE_URL}/extract/`,
        { fileUrl: data.signedUrl, bank: 'ING' },
        { headers: { accept: 'application/json' }, timeout: 60_000 },
      );
      reportData = response.data;
    } catch (err) {
      // 400/422 z pdf-service (np. nieobsługiwany bank, brak transakcji) przekazujemy klientowi,
      // reszta (timeout, 5xx, brak połączenia) to 502 – wcześniej wszystko kończyło się cichym 200
      if (
        axios.isAxiosError(err) &&
        err.response &&
        err.response.status < 500
      ) {
        const detail = (err.response.data as { detail?: unknown })?.detail;
        throw new HttpException(
          typeof detail === 'string' ? detail : 'Could not extract data',
          err.response.status,
        );
      }
      this.logger.error(
        'pdf-service request failed',
        axios.isAxiosError(err) ? err.message : err,
      );
      throw new BadGatewayException('PDF extraction service failed');
    }

    const { error: insertError } = await supabase.from('report_data').insert([
      {
        user_id: userId,
        document_id: documentId,
        from: reportData.from,
        to: reportData.to,
        data: reportData.data,
      },
    ]);
    if (insertError) {
      this.logger.error('Saving report_data failed', insertError);
      throw new InternalServerErrorException('Saving extracted data failed');
    }

    // Bez samych transakcji w odpowiedzi/logach (dane finansowe)
    return {
      from: reportData.from,
      to: reportData.to,
      count: Array.isArray(reportData.data) ? reportData.data.length : 0,
    };
  }

  /**
   * Retrieves a paginated list of documents from the 'documents' table.
   *
   * @param cursor - The page cursor (zero-based) to fetch.
   * @param limit - The number of documents to retrieve per page.
   * @returns A promise that resolves to an array of `Document` instances.
   * @throws Throws an error if the Supabase query fails.
   */
  async getDocumentListByCategory(
    userId: string,
    categoryId: string,
    cursor: number,
    limit: number,
  ): Promise<Document[]> {
    try {
      const from = cursor * limit;
      const to = from + limit - 1;

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('category_id', categoryId)
        .eq('user_id', userId)
        .range(from, to);

      if (error) throw error;

      const documents: Document[] = ((data ?? []) as DocumentRow[]).map((d) => {
        const doc = new Document();
        doc.id = d.id;
        doc.userId = d.user_id;
        doc.filename = d.filename;
        doc.fileId = d.file_id;
        doc.name = d.name;
        doc.createdAt = new Date(d.created_at); // jeśli jest w stringu
        return doc;
      });

      return documents;
    } catch (err: unknown) {
      this.logger.error('Supabase document list failed', err);
      throw err;
    }
  }

  async editDocument(dto: {
    userId: string;
    documentId: string;
    column: EditableDocumentColumn;
    value: string;
  }): Promise<DocumentRow> {
    const { userId, documentId, column, value } = dto;

    // Przeniesienie do kategorii: tylko do własnej
    if (column === 'category_id') {
      await this.assertCategoryOwner(userId, value);
    }

    const { data, error } = await supabase
      .from('documents')
      .update({ [column]: value })
      .eq('user_id', userId)
      .eq('id', documentId)
      .select();

    if (error) {
      this.logger.error('Supabase document update failed', error);
      throw new Error('Document update failed');
    }
    if (!data || data.length === 0) {
      throw new NotFoundException('Document not found');
    }

    return (data as DocumentRow[])[0];
  }

  /** Kategoria musi istnieć i należeć do użytkownika; cudza lub brakująca -> 404 (nie zdradzamy, że istnieje). */
  private async assertCategoryOwner(userId: string, categoryId: string) {
    const { data: category, error } = await supabase
      .from('categories')
      .select('id')
      .eq('id', categoryId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      this.logger.error('Supabase category lookup failed', error);
      throw new InternalServerErrorException('Category lookup failed');
    }
    if (!category) throw new NotFoundException('Category not found');
  }
}
