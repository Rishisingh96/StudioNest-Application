import fs from 'fs';
import { Product } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { CreateProductDTO, UpdateProductDTO } from './product.dto';
import { NotFoundError } from '../../utils/appError';
import cloudinary from '../../config/cloudinary';

export type ProductWithIdAlias = Product & { _id: string };

export class ProductService {
  private static formatProduct(p: Product): ProductWithIdAlias {
    return {
      ...p,
      _id: p.id, // Backward compatibility alias for frontend
    };
  }

  static async getAll(): Promise<ProductWithIdAlias[]> {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return products.map(this.formatProduct);
  }

  static async getById(id: string): Promise<ProductWithIdAlias> {
    const product = await prisma.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    return this.formatProduct(product);
  }

  static async create(dto: CreateProductDTO, filePath?: string): Promise<ProductWithIdAlias> {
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
  ): Promise<ProductWithIdAlias> {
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
}
