import { StudioOrderStatusType } from '../../constants/orderStatus';

export interface ProcessedUploadedFileDTO {
  originalName: string;
  pages: number;
  size: number;
  mimetype: string;
  pdfUrl?: string;
  imageUrl?: string;
  publicId?: string;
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

export type StudioServiceSlug =
  | 'notes-printing'
  | 'photocopy'
  | 'lamination'
  | 'photo-printing'
  | 'digital-restoration'
  | 'banner-poster'
  | 'event-materials'
  | 'invitation-card'
  | 'custom-mug'
  | 'tshirt-printing';

export interface CreateStudioOrderDTO {
  serviceType: StudioServiceSlug;
  totalPrice: number;
  printType?: string;
  totalPages?: number;
  files?: FileItemDTO[];
  quantity?: number;
  laminationType?: string;
  photos?: PhotoItemDTO[];
  specifications?: Record<string, unknown>;
}

export interface UpdateStudioOrderStatusDTO {
  status: StudioOrderStatusType;
}
