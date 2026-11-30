import { Album, IAlbumDocument } from '../../models/album.model';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import {
  ClientAlbumDTO,
  CalculateAlbumPriceResponseDTO,
  CreateAlbumDTO,
  UpdateAlbumDTO,
} from './album.dto';
import { NotFoundError, BadRequestError } from '../../utils/appError';

const localAlbumImageCatalog: Record<string, string[]> = {
  karizma: [
    '/Karizma-album/karizma-album Collection 1.jpg',
    '/Karizma-album/karizma-album Collection 2.jpg',
    '/Karizma-album/karizma-album Collection 3.jpg',
    '/Karizma-album/karizma-album Collection 4.jpg',
    '/Karizma-album/karizma-album Collection 5.jpg',
    '/Karizma-album/karizma-album Collection 6.jpg',
  ],
  normal: [
    '/Normal-album/Normal-album -1.jpg',
    '/Normal-album/Normal-album -2.jpg',
    '/Normal-album/Normal-album -3.jpg',
    '/Normal-album/Normal-album -4.jpg',
    '/Normal-album/Normal-album -5.jpg',
    '/Normal-album/Normal-album -6.jpg',
  ],
  digital: [
    '/Digital Photo Album/Digital-Photo-1.jpg',
    '/Digital Photo Album/Digital-Photo-2.jpg',
    '/Digital Photo Album/Digital-Photo-3.jpg',
    '/Digital Photo Album/Digital-Photo-4.jpg',
    '/Digital Photo Album/Digital-Photo-5.jpg',
    '/Digital Photo Album/Digital-Photo-6.jpg',
  ],
  matte: [
    '/Matte  Glossy Album/Matte - Album - 1.jpg',
    '/Matte  Glossy Album/Matte - Album - 2.jpg',
    '/Matte  Glossy Album/Matte - Album - 3.jpg',
    '/Matte  Glossy Album/Matte - Album - 4.jpg',
  ],
  glossy: [
    '/Matte  Glossy Album/Matte - Album - 1.jpg',
    '/Matte  Glossy Album/Matte - Album - 2.jpg',
    '/Matte  Glossy Album/Matte - Album - 3.jpg',
    '/Matte  Glossy Album/Matte - Album - 4.jpg',
  ],
  canvera: [
    '/Canvera Album/Canvera Album - 1.jpg',
    '/Canvera Album/Canvera Album - 2.jpg',
    '/Canvera Album/Canvera Album - 3.jpg',
  ],
  mini: [
    '/Mini Album  Pocket Album/Mini-Album - 1.jpg',
    '/Mini Album  Pocket Album/Mini-Album - 2.jpg',
    '/Mini Album  Pocket Album/Mini-Album - 3.jpg',
    '/Mini Album  Pocket Album/Mini-Album - 4.jpg',
    '/Mini Album  Pocket Album/Mini-Album - 5.jpg',
    '/Mini Album  Pocket Album/Mini-Album - 6.jpg',
  ],
  flush: [
    '/Flush Mount Album/Flush Mount Album -1.jpg',
    '/Flush Mount Album/Flush Mount Album -2.jpg',
    '/Flush Mount Album/Flush Mount Album -3.jpg',
    '/Flush Mount Album/Flush Mount Album -4.jpg',
    '/Flush Mount Album/Flush Mount Album -5.jpg',
    '/Flush Mount Album/Flush Mount Album -6.jpg',
  ],
};

const resolveLocalPreviewImages = (album: any): string[] | null => {
  const fingerprint = `${album.albumType || ''} ${album.type || ''} ${album.name || ''}`.toLowerCase();
  const matchKey = Object.keys(localAlbumImageCatalog).find((key) => fingerprint.includes(key));
  return matchKey ? localAlbumImageCatalog[matchKey] : null;
};

const sanitizeLocalImagePaths = (images: unknown): string[] => {
  if (!Array.isArray(images)) return [];
  return images.filter((imagePath): imagePath is string => typeof imagePath === 'string' && imagePath.startsWith('/'));
};

export const defaultAlbumConfigs = [
  {
    name: 'Karizma Album',
    albumType: 'Karizma',
    imagesPerSheet: 3,
    pricePerSheet: 100,
    previewImages: localAlbumImageCatalog.karizma,
  },
  {
    name: 'Normal Photo Album',
    albumType: 'Normal',
    imagesPerSheet: 6,
    pricePerSheet: 40,
    previewImages: localAlbumImageCatalog.normal,
  },
  {
    name: 'Digital Photo Album',
    albumType: 'Digital',
    imagesPerSheet: 4,
    pricePerSheet: 70,
    previewImages: localAlbumImageCatalog.digital,
  },
  {
    name: 'Matte Album',
    albumType: 'Matte',
    imagesPerSheet: 4,
    pricePerSheet: 80,
    previewImages: localAlbumImageCatalog.matte,
  },
  {
    name: 'Glossy Album',
    albumType: 'Glossy',
    imagesPerSheet: 4,
    pricePerSheet: 75,
    previewImages: localAlbumImageCatalog.glossy,
  },
  {
    name: 'Canvera Album',
    albumType: 'Canvera',
    imagesPerSheet: 3,
    pricePerSheet: 120,
    previewImages: localAlbumImageCatalog.canvera,
  },
  {
    name: 'Flush Mount Album',
    albumType: 'Flush Mount',
    imagesPerSheet: 2,
    pricePerSheet: 150,
    previewImages: localAlbumImageCatalog.flush,
  },
];

const toClientAlbum = (album: any, index: number): ClientAlbumDTO => {
  const folderId = Number(album.folderId || index + 1);
  const localPreviewImages = resolveLocalPreviewImages(album);
  const dbPreviewImagesRaw =
    (Array.isArray(album.previewImages) && album.previewImages.length > 0 && album.previewImages) ||
    (Array.isArray(album.sampleImages) && album.sampleImages.length > 0 && album.sampleImages) ||
    (Array.isArray(album.images) && album.images.length > 0 && album.images) ||
    null;
  const dbPreviewImages = sanitizeLocalImagePaths(dbPreviewImagesRaw);
  const fallbackPreviewImages = Array.from(
    { length: 6 },
    (_, imageIndex) => `/albums/${folderId}/${imageIndex + 1}.jpg`
  );

  return {
    _id: album._id ? String(album._id) : String(folderId),
    albumType: album.albumType || album.type || album.name,
    name: album.name,
    imagesPerSheet: Number(album.imagesPerSheet),
    pricePerSheet: Number(album.pricePerSheet),
    folderId,
    previewImages: localPreviewImages || (dbPreviewImages.length > 0 ? dbPreviewImages : fallbackPreviewImages),
  };
};

export class AlbumService {
  static async getAllAlbums(): Promise<ClientAlbumDTO[]> {
    const dbAlbums = await Album.find().lean();
    const sourceAlbums = dbAlbums.length > 0 ? dbAlbums : defaultAlbumConfigs;
    return sourceAlbums.map(toClientAlbum);
  }

  static async findAlbumByType(albumType: string): Promise<ClientAlbumDTO | null> {
    const albums = await this.getAllAlbums();
    return (
      albums.find(
        (album) => album.albumType.toLowerCase() === String(albumType || '').toLowerCase()
      ) || null
    );
  }

  static async calculateAlbumPrice(
    albumId: string,
    totalImages: number
  ): Promise<CalculateAlbumPriceResponseDTO> {
    const albums = await this.getAllAlbums();
    const album = albums.find(
      (item) =>
        item._id === String(albumId) ||
        item.albumType.toLowerCase() === String(albumId).toLowerCase()
    );

    if (!album) {
      throw new NotFoundError('Album not found');
    }

    const result = calculateSheetsAndPrice({
      totalImages,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet,
    });

    return {
      albumName: album.name,
      totalImages,
      imagesPerSheet: album.imagesPerSheet,
      sheets: result.sheets,
      pricePerSheet: result.pricePerSheet,
      totalPrice: result.totalPrice,
    };
  }

  static async createAlbum(dto: CreateAlbumDTO): Promise<IAlbumDocument> {
    const album = new Album({
      name: dto.name,
      albumType: dto.albumType || dto.type || dto.name,
      imagesPerSheet: Number(dto.imagesPerSheet),
      pricePerSheet: Number(dto.pricePerSheet),
      folderId: dto.folderId,
      previewImages: dto.previewImages || dto.sampleImages || dto.images || [],
    });
    return album.save();
  }

  static async getAlbumById(id: string): Promise<IAlbumDocument> {
    const album = await Album.findById(id);
    if (!album) {
      throw new NotFoundError('Album not found');
    }
    return album;
  }

  static async updateAlbum(id: string, dto: UpdateAlbumDTO): Promise<IAlbumDocument> {
    const album = await Album.findById(id);
    if (!album) {
      throw new NotFoundError('Album not found');
    }

    if (dto.name !== undefined) album.name = dto.name;
    if (dto.albumType !== undefined || dto.type !== undefined) {
      album.albumType = dto.albumType || dto.type || album.albumType;
    }
    if (dto.imagesPerSheet !== undefined) album.imagesPerSheet = Number(dto.imagesPerSheet);
    if (dto.pricePerSheet !== undefined) album.pricePerSheet = Number(dto.pricePerSheet);
    if (dto.folderId !== undefined) album.folderId = dto.folderId;
    if (dto.previewImages !== undefined) album.previewImages = dto.previewImages;

    return album.save();
  }

  static async deleteAlbum(id: string): Promise<void> {
    const album = await Album.findById(id);
    if (!album) {
      throw new NotFoundError('Album not found');
    }
    await album.deleteOne();
  }
}
