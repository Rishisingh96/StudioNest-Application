import { StudioOrderStatusType } from '../../constants/orderStatus';

export interface ProcessedUploadedFileDTO {
  originalName: string;
  pages: number;
  size: number;
  mimetype: string;
}

export interface CalculatePagesResponseDTO {
  totalPages: number;
  uploadedFiles: ProcessedUploadedFileDTO[];
  message?: string;
}

export interface FileItemDTO {
  originalName?: string;
  filename?: string;
  path?: string;
  size?: number;
  mimetype?: string;
  pages?: number;
  pdfUrl?: string;
  imageUrl?: string;
  publicId?: string;
}

export interface PhotoItemDTO {
  size?: string;
  combo?: string;
  quantity: number;
  price: number;
  fileName?: string;
}

export interface CreateStudioOrderDTO {
  serviceType: 'notes-printing' | 'photocopy' | 'lamination' | 'photo-printing';
  totalPrice: number;
  printType?: string;
  totalPages?: number;
  files?: FileItemDTO[];
  quantity?: number;
  laminationType?: string;
  photos?: PhotoItemDTO[];
}

export interface UpdateStudioOrderStatusDTO {
  status: StudioOrderStatusType;
}
