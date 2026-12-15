import {
  StudioOrder,
  StudioOrderFile,
  StudioOrderPhoto,
  StudioOrderStatus,
  StudioServiceType,
  PrintType,
  LaminationType,
  User,
  Prisma,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { CreateStudioOrderDTO } from './studio.dto';
import { DocumentService } from './document.service';
import { BadRequestError, NotFoundError } from '../../utils/appError';

export type PopulatedStudioOrder = Omit<StudioOrder, 'totalPrice' | 'serviceType' | 'status'> & {
  _id: string;
  serviceType: string;
  status: string;
  totalPrice: number;
  files: Array<Omit<StudioOrderFile, 'size'> & { size: number }>;
  photos: Array<Omit<StudioOrderPhoto, 'price'> & { price: number }>;
  user?: Pick<User, 'id' | 'name' | 'email'>;
};

const SERVICE_TYPE_MAP: Record<string, StudioServiceType> = {
  'notes-printing': StudioServiceType.NOTES_PRINTING,
  photocopy: StudioServiceType.PHOTOCOPY,
  lamination: StudioServiceType.LAMINATION,
  'photo-printing': StudioServiceType.PHOTO_PRINTING,
  'digital-restoration': StudioServiceType.DIGITAL_RESTORATION,
  'banner-poster': StudioServiceType.BANNER_POSTER,
  'event-materials': StudioServiceType.EVENT_MATERIALS,
  'invitation-card': StudioServiceType.INVITATION_CARD,
  'custom-mug': StudioServiceType.CUSTOM_MUG,
  'tshirt-printing': StudioServiceType.TSHIRT_PRINTING,
};

export class StudioService {
  private static formatStudioOrder(order: any): PopulatedStudioOrder {
    return {
      ...order,
      _id: order.id,
      serviceType: String(order.serviceType).toLowerCase().replace(/_/g, '-'),
      status: String(order.status).toLowerCase(),
      totalPrice: Number(order.totalPrice),
      files: Array.isArray(order.files)
        ? order.files.map((f: any) => ({
            ...f,
            size: Number(f.size || 0),
          }))
        : [],
      photos: Array.isArray(order.photos)
        ? order.photos.map((p: any) => ({
            ...p,
            price: Number(p.price || 0),
          }))
        : [],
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

    const rawService = String(dto.serviceType).toLowerCase().trim();
    const serviceTypeEnum = SERVICE_TYPE_MAP[rawService];
    if (!serviceTypeEnum) {
      throw new BadRequestError(`Unsupported studio service type: ${dto.serviceType}`);
    }

    let printTypeEnum: PrintType | null = null;
    if (dto.printType === 'bw') printTypeEnum = PrintType.BW;
    else if (dto.printType === 'color') printTypeEnum = PrintType.COLOR;

    let laminationTypeEnum: LaminationType | null = null;
    if (dto.laminationType === 'glossy') laminationTypeEnum = LaminationType.GLOSSY;
    else if (dto.laminationType === 'matte') laminationTypeEnum = LaminationType.MATTE;

    const filesData = DocumentService.mapNotesFiles(dto.files);
    const photosData =
      serviceTypeEnum === StudioServiceType.PHOTO_PRINTING
        ? DocumentService.mapPhotoItems(dto.photos)
        : Array.isArray(dto.photos) && dto.photos.length > 0
        ? DocumentService.mapPhotoItems(dto.photos)
        : [];

    const created = await prisma.studioOrder.create({
      data: {
        userId,
        serviceType: serviceTypeEnum,
        printType: printTypeEnum,
        totalPages: Number(dto.totalPages) || 0,
        quantity: Number(dto.quantity) || 1,
        laminationType: laminationTypeEnum,
        totalPrice: new Decimal(parsedTotalPrice.toFixed(2)),
        specifications: dto.specifications
          ? (dto.specifications as Prisma.InputJsonValue)
          : Prisma.JsonNull,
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

    return orders.map((o) => this.formatStudioOrder(o));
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

    return orders.map((o) => this.formatStudioOrder(o));
  }

  static async getStudioOrderByIdForUser(
    id: string,
    userId: string,
    isAdmin: boolean = false
  ): Promise<PopulatedStudioOrder | null> {
    const order = await prisma.studioOrder.findFirst({
      where: isAdmin ? { id } : { id, userId },
      include: {
        files: true,
        photos: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return order ? this.formatStudioOrder(order) : null;
  }

  static async cancelStudioOrder(
    id: string,
    userId: string,
    isAdmin: boolean
  ): Promise<PopulatedStudioOrder> {
    const existing = await prisma.studioOrder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Order not found');
    }
    if (!isAdmin && existing.userId !== userId) {
      throw new BadRequestError('You are not authorized to cancel this order');
    }
    if (existing.status !== StudioOrderStatus.PENDING) {
      throw new BadRequestError('Only pending studio orders can be cancelled');
    }

    const updated = await prisma.studioOrder.update({
      where: { id },
      data: { status: StudioOrderStatus.CANCELLED },
      include: {
        files: true,
        photos: true,
      },
    });
    return this.formatStudioOrder(updated);
  }

  static async updateStudioOrderStatus(
    id: string,
    statusStr: string
  ): Promise<PopulatedStudioOrder> {
    let statusEnum: StudioOrderStatus = StudioOrderStatus.PENDING;
    const s = String(statusStr || '').toUpperCase();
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
