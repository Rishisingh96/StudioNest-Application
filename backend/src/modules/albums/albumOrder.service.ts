import { AlbumOrder, IAlbumOrderDocument } from '../../models/albumOrder.model';
import { Album } from '../../models/album.model';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import { NotFoundError, BadRequestError } from '../../utils/appError';
import { CreateAlbumOrderDTO, UpdateAlbumOrderDTO } from './album.dto';

export class AlbumOrderService {
  static async createOrder(
    dto: CreateAlbumOrderDTO,
    userId: string
  ): Promise<IAlbumOrderDocument> {
    const { albumId, images } = dto;

    if (!albumId || !images || images.length === 0) {
      throw new BadRequestError('Album ID and images are required');
    }

    const album = await Album.findById(albumId);
    if (!album) {
      throw new NotFoundError('Album not found');
    }

    const totalImages = dto.totalImages || images.length;
    const calculation = calculateSheetsAndPrice({
      totalImages,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet,
    });

    const albumOrder = await AlbumOrder.create({
      userId,
      albumId,
      images,
      totalImages,
      sheets: calculation.sheets,
      pricePerSheet: calculation.pricePerSheet,
      totalPrice: calculation.totalPrice,
    });

    return (await AlbumOrder.findById(albumOrder._id).populate('albumId'))!;
  }

  static async getUserOrders(userId: string): Promise<IAlbumOrderDocument[]> {
    return AlbumOrder.find({ userId }).populate('albumId').sort({ createdAt: -1 });
  }

  static async getOrderById(orderId: string): Promise<IAlbumOrderDocument> {
    const order = await AlbumOrder.findById(orderId).populate('albumId');
    if (!order) {
      throw new NotFoundError('Album order not found');
    }
    return order;
  }

  static async updateOrder(
    orderId: string,
    dto: UpdateAlbumOrderDTO
  ): Promise<IAlbumOrderDocument> {
    const order = await AlbumOrder.findById(orderId).populate('albumId');
    if (!order) {
      throw new NotFoundError('Album order not found');
    }

    let updateData: any = { ...dto };
    if (dto.images && dto.images.length !== order.totalImages) {
      const album = order.albumId as any;
      const totalImages = dto.images.length;
      const calculation = calculateSheetsAndPrice({
        totalImages,
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: album.pricePerSheet,
      });

      updateData = {
        ...updateData,
        totalImages,
        sheets: calculation.sheets,
        pricePerSheet: calculation.pricePerSheet,
        totalPrice: calculation.totalPrice,
      };
    }

    const updated = await AlbumOrder.findByIdAndUpdate(orderId, updateData, {
      new: true,
    }).populate('albumId');

    return updated!;
  }

  static async deleteOrder(orderId: string): Promise<void> {
    const order = await AlbumOrder.findByIdAndDelete(orderId);
    if (!order) {
      throw new NotFoundError('Album order not found');
    }
  }

  static async getAllOrders(): Promise<IAlbumOrderDocument[]> {
    return AlbumOrder.find({})
      .populate('albumId')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
  }
}
