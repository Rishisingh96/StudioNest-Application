import { ProcessedUploadedFileDTO, CalculatePagesResponseDTO } from './studio.dto';
import { uploadBufferToCloudinary } from '../../utils/cloudinaryUpload';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParseModule = require('pdf-parse');

export class UploadService {
  private static async parsePdfPages(file: Express.Multer.File): Promise<number> {
    try {
      const PDFParseClass = pdfParseModule.PDFParse || pdfParseModule;
      if (typeof PDFParseClass === 'function') {
        const parser = new PDFParseClass({ data: file.buffer });
        const pdfInfo = await parser.getInfo();
        if (typeof parser.destroy === 'function') {
          await parser.destroy();
        }
        const pageCount = Number(pdfInfo?.total) || 0;
        if (pageCount > 0) return pageCount;
      }
      return 1;
    } catch (error) {
      console.warn(`[NotesPrinting] Error parsing PDF ${file.originalname}:`, error);
      return 1;
    }
  }

  private static async getPageCountForFile(file: Express.Multer.File): Promise<number> {
    if (file.mimetype === 'application/pdf') {
      return this.parsePdfPages(file);
    }
    return 1;
  }

  static async calculatePagesFromFiles(
    files: Express.Multer.File[]
  ): Promise<CalculatePagesResponseDTO> {
    if (!files || files.length === 0) {
      return {
        totalPages: 0,
        uploadedFiles: [],
      };
    }

    let totalPages = 0;
    const uploadedFiles: ProcessedUploadedFileDTO[] = [];

    for (const file of files) {
      const pageCount = await this.getPageCountForFile(file);
      totalPages += pageCount;

      const isPdf = file.mimetype === 'application/pdf';
      const cloudResult = await uploadBufferToCloudinary(
        file.buffer,
        'studio-documents',
        isPdf ? 'raw' : 'image',
        file.originalname
      );

      uploadedFiles.push({
        originalName: file.originalname,
        pages: pageCount,
        size: file.size,
        mimetype: file.mimetype,
        ...(cloudResult
          ? isPdf
            ? { pdfUrl: cloudResult.secureUrl, publicId: cloudResult.publicId }
            : { imageUrl: cloudResult.secureUrl, publicId: cloudResult.publicId }
          : {}),
      });
    }

    return { totalPages, uploadedFiles };
  }
}
