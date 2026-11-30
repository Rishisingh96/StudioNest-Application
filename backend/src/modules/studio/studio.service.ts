import { Studio, IStudioOrderDocument } from '../../models/studioOrder.model';
import { CreateStudioOrderDTO } from './studio.dto';
import { DocumentService } from './document.service';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import { StudioOrderStatusType } from '../../constants/orderStatus';

export class StudioService {
  static async createStudioOrder(dto: CreateStudioOrderDTO, userId: string): Promise<IStudioOrderDocument> {
    if (!userId) {
      throw new BadRequestError('User authentication required');
    }

    if (!dto.serviceType) {
      throw new BadRequestError('Service type is required');
    }

    const parsedTotalPrice = Number(dto.totalPrice);
    if (!Number.isFinite(parsedTotalPrice) || parsedTotalPrice < 0) {
      throw new BadRequestError('Invalid total price');
    }

    const baseOrder: Partial<IStudioOrderDocument> = {
      userId: userId as any,
      serviceType: dto.serviceType,
      totalPrice: parsedTotalPrice,
      status: 'pending',
      orderDateTime: new Date(),
    };

    switch (dto.serviceType) {
      case 'notes-printing':
        baseOrder.printType = dto.printType as 'bw' | 'color';
        baseOrder.totalPages = Number(dto.totalPages) || 0;
        baseOrder.files = DocumentService.mapNotesFiles(dto.files);
        break;

      case 'photocopy':
        baseOrder.printType = dto.printType as 'bw' | 'color';
        baseOrder.quantity = Number(dto.quantity) || 0;
        break;

      case 'lamination':
        baseOrder.laminationType = dto.laminationType as 'glossy' | 'matte';
        baseOrder.quantity = Number(dto.quantity) || 0;
        break;

      case 'photo-printing':
        baseOrder.photos = DocumentService.mapPhotoItems(dto.photos);
        break;

      default:
        throw new BadRequestError('Invalid service type');
    }

    const order = new Studio(baseOrder);
    return order.save();
  }

  static async getUserStudioOrders(userId: string): Promise<IStudioOrderDocument[]> {
    return Studio.find({ userId }).sort({ createdAt: -1 }).limit(50);
  }

  static async getAllStudioOrders(): Promise<IStudioOrderDocument[]> {
    return Studio.find({}).populate('userId', 'name email').sort({ createdAt: -1 }).limit(200);
  }

  static async getStudioOrderByIdForUser(
    id: string,
    userId: string
  ): Promise<IStudioOrderDocument | null> {
    return Studio.findOne({ _id: id, userId });
  }

  static async updateStudioOrderStatus(
    id: string,
    status: StudioOrderStatusType
  ): Promise<IStudioOrderDocument> {
    const order = await Studio.findByIdAndUpdate(
      id,
      { status, updatedAt: new Date() },
      { new: true }
    );
    if (!order) {
      throw new NotFoundError('Order not found');
    }
    return order;
  }
}
