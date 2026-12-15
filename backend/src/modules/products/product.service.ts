import fs from 'fs';
import { Product, Review } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { CreateProductDTO, UpdateProductDTO } from './product.dto';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import cloudinary from '../../config/cloudinary';

export type FormattedProduct = Omit<Product, 'price' | 'ratings'> & {
  _id: string;
  price: number;
  ratings: number;
  reviews?: Array<Review & { _id: string }>;
};

export class ProductService {
  private static formatProduct(
    p: Product & { reviews?: Review[] }
  ): FormattedProduct {
    const { reviews, ...rest } = p;
    return {
      ...rest,
      _id: p.id,
      price: Number(p.price),
      ratings: Number(p.ratings),
      ...(reviews
        ? {
            reviews: reviews.map((r) => ({
              ...r,
              _id: r.id,
            })),
          }
        : {}),
    };
  }

  static async getAll(): Promise<FormattedProduct[]> {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return products.map((p) => this.formatProduct(p));
  }

  static async getById(id: string): Promise<FormattedProduct> {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        reviews: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    return this.formatProduct(product);
  }

  static async create(dto: CreateProductDTO, filePath?: string): Promise<FormattedProduct> {
    let imageUrl = dto.imageUrl || '';

    if (filePath) {
      try {
        const result = await cloudinary.uploader.upload(filePath);
        imageUrl = result.secure_url;
      } finally {
        await fs.promises.unlink(filePath).catch((err) =>
          console.warn(`Failed to clean up temporary file: ${filePath}`, err)
        );
      }
    }

    const priceDecimal = new Decimal(Number(dto.price || 0).toFixed(2));
    const stockInt = Number(dto.stock || 0);

    const product = await prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: priceDecimal,
        category: dto.category,
        stock: stockInt,
        imageUrl,
      },
    });

    return this.formatProduct(product);
  }

  static async update(
    id: string,
    dto: UpdateProductDTO,
    filePath?: string
  ): Promise<FormattedProduct> {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      if (filePath) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
      throw new NotFoundError('Product not found');
    }

    let imageUrl = existing.imageUrl;
    if (filePath) {
      try {
        const result = await cloudinary.uploader.upload(filePath);
        imageUrl = result.secure_url;
      } finally {
        await fs.promises.unlink(filePath).catch((err) =>
          console.warn(`Failed to clean up temporary file: ${filePath}`, err)
        );
      }
    }

    const updateData: Partial<Product> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.price !== undefined) updateData.price = new Decimal(Number(dto.price).toFixed(2));
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.stock !== undefined) updateData.stock = Number(dto.stock);
    if (filePath) updateData.imageUrl = imageUrl;

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    return this.formatProduct(updated);
  }

  static async delete(id: string): Promise<void> {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Product not found');
    }
    await prisma.product.delete({ where: { id } });
  }

  static async createOrUpdateReview(
    productId: string,
    userId: string,
    userName: string,
    rating: number,
    comment: string
  ): Promise<FormattedProduct> {
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new BadRequestError('Rating must be an integer between 1 and 5');
    }
    if (!comment || !comment.trim()) {
      throw new BadRequestError('Review comment is required');
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new NotFoundError('Product not found');
      }

      await tx.review.upsert({
        where: {
          uq_product_user_review: {
            productId,
            userId,
          },
        },
        update: {
          name: userName,
          rating: numericRating,
          comment: comment.trim(),
        },
        create: {
          productId,
          userId,
          name: userName,
          rating: numericRating,
          comment: comment.trim(),
        },
      });

      const stats = await tx.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      return tx.product.update({
        where: { id: productId },
        data: {
          ratings: new Decimal(Number(stats._avg.rating || 0).toFixed(2)),
          numReviews: stats._count.rating,
        },
        include: {
          reviews: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    return this.formatProduct(updatedProduct);
  }
}
