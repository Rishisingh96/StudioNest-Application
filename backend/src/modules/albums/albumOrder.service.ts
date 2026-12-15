import { prisma } from '../../database/prisma';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import { NotFoundError, BadRequestError } from '../../utils/appError';
import { CreateAlbumOrderDTO, UpdateAlbumOrderDTO } from './album.dto';
import { StudioOrderStatus } from '@prisma/client';

export interface FormattedAlbumOrder {
  _id: string;
  id: string;
  userId: string;
  albumId: any;
  album?: any;
  images: string[];
  totalImages: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
  status: string;
  user?: any;
  createdAt: Date;
  updatedAt: Date;
}

const formatAlbumOrder = (order: any): FormattedAlbumOrder => {
  const formattedAlbum = order.album
    ? {
        ...order.album,
        _id: order.album.id,
        pricePerSheet: Number(order.album.pricePerSheet),
      }
    : null;

  const formattedUser = order.user
    ? {
        ...order.user,
        _id: order.user.id,
      }
    : null;

  return {
    _id: order.id,
    id: order.id,
    userId: order.userId,
    albumId: formattedAlbum || order.albumId,
    album: formattedAlbum || undefined,
    images: order.images || [],
    totalImages: order.totalImages,
    sheets: order.sheets,
    pricePerSheet: Number(order.pricePerSheet),
    totalPrice: Number(order.totalPrice),
    status: String(order.status || 'PENDING').toLowerCase(),
    user: formattedUser || undefined,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};

export class AlbumOrderService {
  static async createOrder(
    dto: CreateAlbumOrderDTO,
    userId: string
  ): Promise<FormattedAlbumOrder> {
    const { albumId, images } = dto;

    if (!albumId || !images || images.length === 0) {
      throw new BadRequestError('Album ID and images are required');
    }

    let album = await prisma.album.findUnique({
      where: { id: albumId },
    });

    // Support matching by albumType/name slug if UUID wasn't sent directly
    if (!album) {
      album = await prisma.album.findFirst({
        where: {
          OR: [
            { albumType: { equals: albumId, mode: 'insensitive' } },
            { name: { equals: albumId, mode: 'insensitive' } },
          ],
        },
      });
    }

    if (!album) {
      throw new NotFoundError('Album not found');
    }

    const totalImages = dto.totalImages || images.length;
    const calculation = calculateSheetsAndPrice({
      totalImages,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: Number(album.pricePerSheet),
    });

    const albumOrder = await prisma.albumOrder.create({
      data: {
        userId,
        albumId: album.id,
        images,
        totalImages,
        sheets: calculation.sheets,
        pricePerSheet: calculation.pricePerSheet,
        totalPrice: calculation.totalPrice,
        status: StudioOrderStatus.PENDING,
      },
      include: {
        album: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return formatAlbumOrder(albumOrder);
  }

  static async getUserOrders(userId: string): Promise<FormattedAlbumOrder[]> {
    const orders = await prisma.albumOrder.findMany({
      where: { userId },
      include: { album: true },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(formatAlbumOrder);
  }

  static async getOrderById(orderId: string): Promise<FormattedAlbumOrder> {
    const order = await prisma.albumOrder.findUnique({
      where: { id: orderId },
      include: {
        album: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!order) {
      throw new NotFoundError('Album order not found');
    }
    return formatAlbumOrder(order);
  }

  static async updateOrder(
    orderId: string,
    dto: UpdateAlbumOrderDTO
  ): Promise<FormattedAlbumOrder> {
    const existing = await prisma.albumOrder.findUnique({
      where: { id: orderId },
      include: { album: true },
    });
    if (!existing) {
      throw new NotFoundError('Album order not found');
    }

    const updateData: any = {};

    if (dto.status) {
      const upperStatus = dto.status.toUpperCase();
      if (Object.values(StudioOrderStatus).includes(upperStatus as StudioOrderStatus)) {
        updateData.status = upperStatus as StudioOrderStatus;
      }
    }

    if (dto.images && dto.images.length !== existing.totalImages) {
      const album = existing.album;
      const totalImages = dto.images.length;
      const calculation = calculateSheetsAndPrice({
        totalImages,
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: Number(album.pricePerSheet),
      });

      updateData.images = dto.images;
      updateData.totalImages = totalImages;
      updateData.sheets = calculation.sheets;
      updateData.pricePerSheet = calculation.pricePerSheet;
      updateData.totalPrice = calculation.totalPrice;
    } else if (dto.images) {
      updateData.images = dto.images;
    }

    const updated = await prisma.albumOrder.update({
      where: { id: orderId },
      data: updateData,
      include: {
        album: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return formatAlbumOrder(updated);
  }

  static async deleteOrder(orderId: string): Promise<void> {
    const existing = await prisma.albumOrder.findUnique({
      where: { id: orderId },
    });
    if (!existing) {
      throw new NotFoundError('Album order not found');
    }
    await prisma.albumOrder.delete({
      where: { id: orderId },
    });
  }

  static async getAllOrders(): Promise<FormattedAlbumOrder[]> {
    const orders = await prisma.albumOrder.findMany({
      include: {
        album: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(formatAlbumOrder);
  }
}
