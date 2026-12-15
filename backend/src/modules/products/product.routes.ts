import { Router } from 'express';
import { ProductController } from './product.controller';
import { protect, admin } from '../../middleware/auth.middleware';
import { uploadProductImage } from '../../middleware/upload.middleware';

const router = Router();

router
  .route('/')
  .get(ProductController.getProducts)
  .post(protect, admin, uploadProductImage, ProductController.createProduct);

router
  .route('/:id')
  .get(ProductController.getProductById)
  .put(protect, admin, uploadProductImage, ProductController.updateProduct)
  .delete(protect, admin, ProductController.deleteProduct);

router.post('/:id/reviews', protect, ProductController.addReview);

export default router;
