import { Request, Response, NextFunction } from 'express';
import { ProductService } from './product.service';
import { UnauthorizedError } from '../../utils/appError';

export class ProductController {
  static async getProducts(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const products = await ProductService.getAll();
      res.status(200).json(products);
    } catch (error) {
      next(error);
    }
  }

  static async getProductById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const product = await ProductService.getById(id);
      res.status(200).json(product);
    } catch (error) {
      next(error);
    }
  }

  static async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filePath = req.file?.path;
      const product = await ProductService.create(req.body, filePath);
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  }

  static async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const filePath = req.file?.path;
      const product = await ProductService.update(id, req.body, filePath);
      res.status(200).json(product);
    } catch (error) {
      next(error);
    }
  }

  static async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await ProductService.delete(id);
      res.status(200).json({ message: 'Product removed' });
    } catch (error) {
      next(error);
    }
  }

  static async addReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const { rating, comment } = req.body;
      const product = await ProductService.createOrUpdateReview(
        id,
        req.user.id,
        req.user.name,
        Number(rating),
        String(comment || '')
      );
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  }
}
