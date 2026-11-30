import {
  StudioOrder,
  StudioOrderFile,
  StudioOrderPhoto,
  StudioOrderStatus,
  StudioServiceType,
  PrintType,
  LaminationType,
  User,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { CreateStudioOrderDTO } from './studio.dto';
import { DocumentService } from './document.service';
import { BadRequestError, NotFoundError } from '../../utils/appError';

export type PopulatedStudioOrder = StudioOrder & {
  _id: string;
  files: StudioOrderFile[];
  photos: StudioOrderPhoto[];
  user?: Pick<User, 'id' | 'name' | 'email'>;
};

export class StudioService {
  private static formatStudioOrder(order: any): PopulatedStudioOrder {
    return {
      ...order,
      _id: order.id,
    };
  }

  static async createStudioOrder(
    dto: CreateStudioOrderDTO,
    userId: string
  ): Promise<PopulatedStudioOrder> {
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

    let serviceTypeEnum: StudioServiceType = StudioServiceType.NOTES_PRINTING;
    const rawService = String(dto.serviceType).toLowerCase();
    if (rawService === 'photocopy') serviceTypeEnum = StudioServiceType.PHOTOCOPY;
    else if (rawService === 'lamination') serviceTypeEnum = StudioServiceType.LAMINATION;
    else if (rawService === 'photo-printing') serviceTypeEnum = StudioServiceType.PHOTO_PRINTING;

    let printTypeEnum: PrintType | null = null;
    if (dto.printType === 'bw') printTypeEnum = PrintType.BW;
    else if (dto.printType === 'color') printTypeEnum = PrintType.COLOR;

    let laminationTypeEnum: LaminationType | null = null;
    if (dto.laminationType === 'glossy') laminationTypeEnum = LaminationType.GLOSSY;
    else if (dto.laminationType === 'matte') laminationTypeEnum = LaminationType.MATTE;

    const filesData = DocumentService.mapNotesFiles(dto.files);
    const photosData = DocumentService.mapPhotoItems(dto.photos);

    const created = await prisma.studioOrder.create({
      data: {
        userId,
        serviceType: serviceTypeEnum,
        printType: printTypeEnum,
        totalPages: Number(dto.totalPages) || 0,
        quantity: Number(dto.quantity) || 0,
        laminationType: laminationTypeEnum,
        totalPrice: new Decimal(parsedTotalPrice.toFixed(2)),
        status: StudioOrderStatus.PENDING,
        orderDateTime: new Date(),
        files: {
          create: filesData.map((f) => ({
            originalName: f.originalName || '',
            filename: f.filename || '',
            path: f.path || '',
            size: BigInt(f.size || 0),
            mimetype: f.mimetype || '',
            pages: Number(f.pages || 0),
            pdfUrl: f.pdfUrl || '',
            imageUrl: f.imageUrl || '',
            publicId: f.publicId || '',
          })),
        },
        photos: {
          create: photosData.map((p) => ({
            size: p.size || '4x6',
            combo: p.combo || '',
            quantity: Number(p.quantity || 1),
            price: new Decimal(Number(p.price || 0).toFixed(2)),
            fileName: p.fileName || '',
          })),
        },
      },
      include: {
        files: true,
        photos: true,
      },
    });

    return this.formatStudioOrder(created);
  }

  static async getUserStudioOrders(userId: string): Promise<PopulatedStudioOrder[]> {
    const orders = await prisma.studioOrder.findMany({
      where: { userId },
      include: {
        files: true,
        photos: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return orders.map(this.formatStudioOrder);
  }

  static async getAllStudioOrders(): Promise<PopulatedStudioOrder[]> {
    const orders = await prisma.studioOrder.findMany({
      include: {
        files: true,
        photos: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return orders.map(this.formatStudioOrder);
  }

  static async getStudioOrderByIdForUser(
    id: string,
    userId: string
  ): Promise<PopulatedStudioOrder | null> {
    const order = await prisma.studioOrder.findFirst({
      where: { id, userId },
      include: {
        files: true,
        photos: true,
      },
    });

    return order ? this.formatStudioOrder(order) : null;
  }

  static async updateStudioOrderStatus(
    id: string,
    statusStr: string
  ): Promise<PopulatedStudioOrder> {
    let statusEnum: StudioOrderStatus = StudioOrderStatus.PENDING;
    const s = statusStr.toUpperCase();
    if (s === 'PROCESSING') statusEnum = StudioOrderStatus.PROCESSING;
    else if (s === 'COMPLETED') statusEnum = StudioOrderStatus.COMPLETED;
    else if (s === 'CANCELLED') statusEnum = StudioOrderStatus.CANCELLED;

    const existing = await prisma.studioOrder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Order not found');
    }

    const updated = await prisma.studioOrder.update({
      where: { id },
      data: { status: statusEnum },
      include: {
        files: true,
        photos: true,
      },
    });

    return this.formatStudioOrder(updated);
  }
}
