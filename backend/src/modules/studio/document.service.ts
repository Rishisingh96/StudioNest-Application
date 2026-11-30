import { BadRequestError } from '../../utils/appError';
import { FileItemDTO, PhotoItemDTO } from './studio.dto';

export interface IFileItem {
  originalName: string;
  filename: string;
  path: string;
  size: number;
  mimetype: string;
  pages: number;
  pdfUrl?: string;
  imageUrl?: string;
  publicId?: string;
}

export interface IPhotoItem {
  size: string;
  combo?: string;
  quantity: number;
  price: number;
  fileName?: string;
}

export class DocumentService {
  static mapNotesFiles(files?: FileItemDTO[]): IFileItem[] {
    if (!Array.isArray(files)) return [];
    return files.map((file) => ({
      originalName: file?.originalName || '',
      filename: file?.filename || '',
      path: file?.path || '',
      size: Number(file?.size) || 0,
      mimetype: file?.mimetype || '',
      pages: Number(file?.pages) || 0,
      pdfUrl: file?.pdfUrl || '',
      imageUrl: file?.imageUrl || '',
      publicId: file?.publicId || '',
    }));
  }

  static mapPhotoItems(photos?: PhotoItemDTO[]): IPhotoItem[] {
    if (!Array.isArray(photos) || photos.length === 0) {
      throw new BadRequestError('At least one photo is required');
    }

    return photos.map((photo) => ({
      size: photo?.size || '',
      combo: photo?.combo || '',
      quantity: Number(photo?.quantity) || 0,
      price: Number(photo?.price) || 0,
      fileName: photo?.fileName || '',
    }));
  }
}
