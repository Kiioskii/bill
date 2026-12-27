import {
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import * as FileType from 'file-type';
import mime from 'mime-types';
import { execFile } from 'child_process';
import { tmpdir } from 'os';
import TurndownService from 'turndown';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { promises as fs } from 'fs';
import { promisify } from 'util';
import { supabase } from 'src/config/supabase';
import { IDoc, TextService } from 'src/text/text.service';
import * as mammoth from 'mammoth';

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

// execFile zamiast exec: argumenty nie przechodzą przez shell (brak command injection)
const execFileAsync = promisify(execFile);
@Injectable()
export class FilesService {
  constructor(private readonly textService: TextService) {}
  private turndownService = new TurndownService();

  private readonly MIME_TYPES: Record<string, string> = {
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pdf: 'application/pdf',
    googleDoc: 'application/vnd.google-apps.document',
    googleSheet: 'application/vnd.google-apps.spreadsheet',
  };

  private readonly mimeTypes = {
    text: {
      extensions: ['.txt', '.md', '.json', '.html', '.csv'],
      mimes: [
        'text/plain',
        'text/markdown',
        'application/json',
        'text/html',
        'text/csv',
      ],
    },
    audio: {
      extensions: ['.mp3', '.wav', '.ogg'],
      mimes: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
    },
    image: {
      extensions: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'],
      mimes: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/bmp',
        'image/webp',
      ],
    },
    document: {
      extensions: ['.pdf', '.doc', '.docx', '.xls', '.xlsx'],
      mimes: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
    },
  };

  /**
   * Determines the MIME type from a Buffer.
   * @param fileBuffer - The file content as a Buffer.
   * @param fileName - The name of the file.
   * @returns The MIME type as a string.
   */
  async getMimeTypeFromBuffer(
    fileBuffer: Buffer,
    fileName: string,
  ): Promise<string> {
    const fileTypeResult = await FileType.fileTypeFromBuffer(fileBuffer);

    if (fileTypeResult) {
      return fileTypeResult.mime;
    } else {
      const mimeType = mime.lookup(fileName);
      if (mimeType) {
        return mimeType;
      } else {
        return 'application/octet-stream';
      }
    }
  }

  async getFileFromStorage(fileName: string): Promise<Blob> {
    const { data, error } = await supabase.storage
      .from('documents')
      .download(fileName);

    if (error || !data) {
      throw new NotFoundException('File not found');
    }
    return data;
  }

  // MIME Type Operations
  /**
   * Gets the MIME type of a file.
   * @param filePath - The path to the file.
   * @returns The MIME type as a string.
   */
  async getMimeType(fileName: string): Promise<string> {
    try {
      const data = await this.getFileFromStorage(fileName);

      const arrayBuffer = await data.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);

      return this.getMimeTypeFromBuffer(fileBuffer, fileName);
    } catch (error: unknown) {
      console.error(`Failed to get MIME type: ${errorMessage(error)}`);
      throw error;
    }
  }

  /**
   * Determines the file category based on the MIME type.
   * @param mimeType - The MIME type of the file.
   * @returns The file category as "text", "audio", "image", or "document".
   */
  getFileCategoryFromMimeType(
    mimeType: string,
  ): 'text' | 'audio' | 'image' | 'document' {
    for (const [category, typeInfo] of Object.entries(this.mimeTypes)) {
      if (typeInfo.mimes.includes(mimeType)) {
        return category as 'text' | 'audio' | 'image' | 'document';
      }
    }
    // Default to "document" if no match is found
    return 'document';
  }

  /**
   * Converts CSV content to Markdown.
   * @param csvContent - The CSV content as a string.
   * @returns The Markdown representation of the CSV.
   */
  private csvToMarkdown(csvContent: string): string {
    const [headerLine, ...lines] = csvContent.split('\n');
    const headers = headerLine.split(',');
    const markdownLines = [
      `| ${headers.join(' | ')} |`,
      `| ${headers.map(() => '---').join(' | ')} |`,
      ...lines.map((line) => `| ${line.split(',').join(' | ')} |`),
    ];
    return markdownLines.join('\n');
  }

  /**
   * Converts HTML content to Markdown.
   * @param filePath - The path to the HTML file.
   * @returns The Markdown content as a string.
   */
  private async convertHTMLToMarkdown(filePath: string): Promise<string> {
    try {
      const dataFile = await this.getFileFromStorage(filePath);
      const buffer = Buffer.from(await dataFile.arrayBuffer());
      const { value: html } = await mammoth.convertToHtml({ buffer });
      return this.turndownService.turndown(html);
    } catch (error: unknown) {
      console.error(
        `Failed to convert HTML to Markdown: ${errorMessage(error)}`,
      );
      throw error;
    }
  }

  // Conversion Utilities
  /**
   * Processes an Office file and returns its Markdown content and PDF path.
   * @param filePath - The path to the Office file.
   * @returns An object containing the Markdown content and PDF path.
   */
  async processOfficeFile(
    fileName: string,
    mimeType: string,
  ): Promise<{ markdown: string }> {
    const tempFiles: string[] = [];

    try {
      let markdown: string;
      if (mimeType === this.MIME_TYPES.xls) {
        const dataFile = await this.getFileFromStorage(fileName);
        const buffer = Buffer.from(await dataFile.arrayBuffer());
        const csvContent = buffer.toString('utf-8');

        markdown = this.csvToMarkdown(csvContent);
      } else {
        markdown = await this.convertHTMLToMarkdown(fileName);
      }

      return { markdown };
    } catch (error: unknown) {
      console.error(`Failed to process Office file: ${errorMessage(error)}`);
      throw error;
    } finally {
      // Clean up temporary files, but not the PDF
      for (const tempFile of tempFiles) {
        await fs.unlink(tempFile).catch(() => {});
      }
    }
  }

  // External Tools Checks
  /**
   * Checks if an external command-line tool is available.
   * @param toolName - The name of the tool (e.g., "pdftohtml").
   */
  private async checkExternalTool(toolName: string): Promise<void> {
    try {
      await execFileAsync('which', [toolName]);
    } catch {
      throw new Error(`${toolName} is not installed or not in PATH`);
    }
  }

  // PDF Operations
  /**
   * Reads a PDF file and converts it to Markdown.
   * Plik trafia do własnego katalogu tymczasowego w os.tmpdir() (na K8s: emptyDir /tmp),
   * a nazwy plików na dysku są stałe – nic z requestu nie trafia do ścieżki ani komendy.
   * @param fileName - Storage path of the PDF file.
   * @returns The Markdown content as a string.
   */
  private async readPdfFile(fileName: string): Promise<string> {
    await this.checkExternalTool('pdftohtml');

    const workDir = await fs.mkdtemp(join(tmpdir(), 'bill-pdf-'));
    const pdfPath = join(workDir, 'input.pdf');
    const htmlPath = join(workDir, 'output.html');

    try {
      const file = await this.getFileFromStorage(fileName);
      await fs.writeFile(pdfPath, Buffer.from(await file.arrayBuffer()));

      await execFileAsync('pdftohtml', [
        '-s',
        '-i',
        '-noframes',
        pdfPath,
        htmlPath,
      ]);

      // pdftohtml potrafi dopisać sufiks do nazwy wyjściowej – bierzemy pierwszy .html z katalogu
      const htmlFile = (await fs.readdir(workDir)).find((name) =>
        name.endsWith('.html'),
      );
      if (!htmlFile) throw new Error('pdftohtml did not produce HTML output');

      let htmlContent = await fs.readFile(join(workDir, htmlFile), 'utf-8');
      htmlContent = htmlContent.replace(/<!--[\s\S]*?-->/g, '');
      htmlContent = htmlContent.replace(/<title>.*?<\/title>/i, '');
      const markdownContent = this.turndownService.turndown(htmlContent);

      return markdownContent;
    } catch (error: unknown) {
      console.error(`Failed to read PDF file: ${errorMessage(error)}`);
      throw error;
    } finally {
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  async readDocumentFile(fileName: string, userId: string): Promise<IDoc> {
    try {
      const mimeType = await this.getMimeType(fileName);
      if (!this.mimeTypes.document.mimes.includes(mimeType)) {
        throw new UnsupportedMediaTypeException(
          `Unsupported document file MIME type: ${mimeType}`,
        );
      }

      let content: string;

      if (
        [
          this.MIME_TYPES.doc,
          this.MIME_TYPES.docx,
          this.MIME_TYPES.xls,
          this.MIME_TYPES.xlsx,
        ].includes(mimeType)
      ) {
        console.log('Processing office file...', mimeType);
        const { markdown } = await this.processOfficeFile(fileName, mimeType);
        content = markdown;
      } else if (mimeType === this.MIME_TYPES.pdf) {
        content = await this.readPdfFile(fileName);
      } else {
        throw new UnsupportedMediaTypeException(
          `Unsupported document file MIME type: ${mimeType}`,
        );
      }

      const additionalMetadata = {
        userId,
        name: fileName,
        mimeType: mimeType,
      };

      const doc = await this.textService.document(
        content.trim(),
        undefined,
        additionalMetadata,
      );

      return doc;
    } catch (error: unknown) {
      console.error(`Failed to read document file: ${errorMessage(error)}`);
      throw error;
    }
  }

  /**
   * Checks if a file's MIME type matches the expected type.
   * @param filePath - The path to the file.
   * @param type - The expected type ("audio" | "text" | "image").
   */
  private async checkMimeType(
    filePath: string,
    type: 'audio' | 'text' | 'image',
  ): Promise<void> {
    const mimeType = await this.getMimeType(filePath);

    if (!this.mimeTypes[type].mimes.includes(mimeType)) {
      throw new UnsupportedMediaTypeException(
        `Unsupported MIME type for ${type}: ${mimeType}`,
      );
    }
  }

  async processFile(fileName: string, userId: string, chunkSize?: number) {
    const fileUUID = uuidv4();

    const mimeType = await this.getMimeType(fileName);
    const type = this.getFileCategoryFromMimeType(mimeType);
    let docs: IDoc[] = [];
    switch (type) {
      case 'text': {
        console.log('TEXT');
        const databaseFile = await this.getFileFromStorage(fileName);
        const textContent = await databaseFile.text();
        if (chunkSize) {
          const baseMetadata = {
            name: fileName,
            mimeType,
            source_uuid: fileUUID,
          };
          const chunks = await this.textService.split(
            textContent,
            chunkSize,
            baseMetadata,
          );
          docs = chunks.map((chunk) => ({
            ...chunk,
            metadata: {
              ...chunk.metadata,
              uuid: uuidv4(), // Generate a new UUID for each chunk
            },
          }));
        } else {
          docs = [
            await this.textService.document(textContent, undefined, {
              name: fileName,
              mimeType,
              source_uuid: fileUUID,
              uuid: uuidv4(),
            }),
          ];
        }
        break;
      }
      case 'document': {
        console.log('DOCUMENT');
        const docContent = await this.readDocumentFile(fileName, userId);
        if (chunkSize) {
          docs = await this.textService.split(docContent.text, chunkSize);
        } else {
          docs = [docContent];
        }
        break;
      }
      default:
        throw new UnsupportedMediaTypeException(
          `Unsupported file type: ${type}`,
        );
    }

    return { docs };
  }
}
