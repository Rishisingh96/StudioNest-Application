export interface ClientAlbumDTO {
  _id: string;
  albumType: string;
  name: string;
  imagesPerSheet: number;
  pricePerSheet: number;
  folderId: number;
  previewImages: string[];
}

export interface CalculateAlbumPriceDTO {
  albumId: string;
  totalImages: number;
}

export interface CalculateAlbumPriceResponseDTO {
  albumName: string;
  totalImages: number;
  imagesPerSheet: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
}

export interface AlbumCheckoutCalculationDTO {
  albumType: string;
  totalImages: number;
}

export interface CreateAlbumDTO {
  name: string;
  albumType?: string;
  type?: string;
  imagesPerSheet: number;
  pricePerSheet: number;
  folderId?: number;
  previewImages?: string[];
  sampleImages?: string[];
  images?: string[];
}

export interface UpdateAlbumDTO {
  name?: string;
  albumType?: string;
  type?: string;
  imagesPerSheet?: number;
  pricePerSheet?: number;
  folderId?: number;
  previewImages?: string[];
}

export interface CreateAlbumOrderDTO {
  albumId: string;
  images: string[];
  totalImages?: number;
}

export interface UpdateAlbumOrderDTO {
  images?: string[];
  status?: string;
}
