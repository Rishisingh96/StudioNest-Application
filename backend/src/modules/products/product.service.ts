import fs from 'fs';
import { Product, IProductDocument } from '../../models/product.model';
import { CreateProductDTO, UpdateProductDTO } from './product.dto';
import { NotFoundError } from '../../utils/appError';
import cloudinary from '../../config/cloudinary';

export class ProductService {
  static async getAll(): Promise<IProductDocument[]> {
    return Product.find({});
  }

  static async getById(id: string): Promise<IProductDocument> {
    const product = await Product.findById(id);
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    return product;
  }

  static async create(dto: CreateProductDTO, filePath?: string): Promise<IProductDocument> {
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

    const product = new Product({
      name: dto.name,
      description: dto.description,
      price: Number(dto.price),
      category: dto.category,
      stock: Number(dto.stock),
      imageUrl,
    });

    return product.save();
  }

  static async update(id: string, dto: UpdateProductDTO, filePath?: string): Promise<IProductDocument> {
    const product = await Product.findById(id);
    if (!product) {
      if (filePath) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
      throw new NotFoundError('Product not found');
    }

    if (dto.name !== undefined) product.name = dto.name;
    if (dto.description !== undefined) product.description = dto.description;
    if (dto.price !== undefined) product.price = Number(dto.price);
    if (dto.category !== undefined) product.category = dto.category;
    if (dto.stock !== undefined) product.stock = Number(dto.stock);

    if (filePath) {
      try {
        const result = await cloudinary.uploader.upload(filePath);
        product.imageUrl = result.secure_url;
      } finally {
        await fs.promises.unlink(filePath).catch((err) =>
          console.warn(`Failed to clean up temporary file: ${filePath}`, err)
        );
      }
    }

    return product.save();
  }

  static async delete(id: string): Promise<void> {
    const product = await Product.findById(id);
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    await product.deleteOne();
  }
}
