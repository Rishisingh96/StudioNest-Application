import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { Product } from '../models/product.model';
import { Album } from '../models/album.model';
import { UserRole } from '../constants/roles';

const seedDatabase = async (): Promise<void> => {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // 1. Seed Admin User
    const existingAdmin = await User.findOne({ email: 'admin@rishi.com' });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Rishi@9838', salt);
      await User.create({
        name: 'Admin User',
        email: 'admin@rishi.com',
        password: hashedPassword,
        role: UserRole.ADMIN,
      });
      console.log('✅ Admin user created');
    } else {
      console.log('ℹ️ Admin user already exists');
    }

    // 2. Seed Products
    const productCount = await Product.countDocuments({});
    if (productCount === 0) {
      const products = [
        {
          name: 'Wireless Noise-Cancelling Headphones',
          description: 'Immersive sound experience with advanced active noise cancellation.',
          price: 299.99,
          category: 'Electronics',
          stock: 15,
          imageUrl:
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
          ratings: 4.8,
          numReviews: 24,
        },
        {
          name: 'Minimalist Modern Chair',
          description: 'A stylish and comfortable addition to any contemporary living room.',
          price: 150.0,
          category: 'Furniture',
          stock: 30,
          imageUrl:
            'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
          ratings: 4.2,
          numReviews: 12,
        },
        {
          name: 'Professional DSLR Camera',
          description: 'Capture stunning moments with high-resolution clarity and speed.',
          price: 1199.99,
          category: 'Electronics',
          stock: 8,
          imageUrl:
            'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
          ratings: 4.9,
          numReviews: 50,
        },
        {
          name: 'Classic White Sneakers',
          description: 'Versatile and comfortable, a staple for any casual outfit.',
          price: 85.0,
          category: 'Clothing',
          stock: 50,
          imageUrl:
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
          ratings: 4.5,
          numReviews: 89,
        },
      ];
      await Product.insertMany(products);
      console.log(`✅ Seeded ${products.length} products`);
    } else {
      console.log(`ℹ️ Products already exist (${productCount} found)`);
    }

    // 3. Seed Albums
    const albumCount = await Album.countDocuments({});
    if (albumCount === 0) {
      const albums = [
        {
          name: 'Karizma Album',
          albumType: 'Karizma',
          type: 'Premium',
          description: 'Premium quality album with professional printing and binding.',
          imagesPerSheet: 3,
          pricePerSheet: 100,
          folderId: 1,
          isRecommended: true,
          previewImages: [
            '/Karizma-album/karizma-album Collection 1.jpg',
            '/Karizma-album/karizma-album Collection 2.jpg',
            '/Karizma-album/karizma-album Collection 3.jpg',
            '/Karizma-album/karizma-album Collection 4.jpg',
            '/Karizma-album/karizma-album Collection 5.jpg',
            '/Karizma-album/karizma-album Collection 6.jpg',
          ],
        },
        {
          name: 'Normal Photo Album',
          albumType: 'Normal',
          type: 'Standard',
          description: 'Standard photo album with good quality printing.',
          imagesPerSheet: 6,
          pricePerSheet: 40,
          folderId: 2,
          isRecommended: false,
          previewImages: [
            '/Normal-album/Normal-album -1.jpg',
            '/Normal-album/Normal-album -2.jpg',
            '/Normal-album/Normal-album -3.jpg',
            '/Normal-album/Normal-album -4.jpg',
            '/Normal-album/Normal-album -5.jpg',
            '/Normal-album/Normal-album -6.jpg',
          ],
        },
        {
          name: 'Digital Photo Album',
          albumType: 'Digital',
          type: 'Digital',
          description: 'Modern digital album with high-resolution printing.',
          imagesPerSheet: 4,
          pricePerSheet: 70,
          folderId: 3,
          isRecommended: false,
          previewImages: [
            '/Digital Photo Album/Digital-Photo-1.jpg',
            '/Digital Photo Album/Digital-Photo-2.jpg',
            '/Digital Photo Album/Digital-Photo-3.jpg',
            '/Digital Photo Album/Digital-Photo-4.jpg',
            '/Digital Photo Album/Digital-Photo-5.jpg',
            '/Digital Photo Album/Digital-Photo-6.jpg',
          ],
        },
        {
          name: 'Matte Album',
          albumType: 'Matte',
          type: 'Premium',
          description: 'Elegant matte finish album with non-reflective pages.',
          imagesPerSheet: 4,
          pricePerSheet: 80,
          folderId: 4,
          isRecommended: false,
          previewImages: [
            '/Matte  Glossy Album/Matte - Album - 1.jpg',
            '/Matte  Glossy Album/Matte - Album - 2.jpg',
            '/Matte  Glossy Album/Matte - Album - 3.jpg',
            '/Matte  Glossy Album/Matte - Album - 4.jpg',
          ],
        },
        {
          name: 'Glossy Album',
          albumType: 'Glossy',
          type: 'Premium',
          description: 'Vibrant glossy finish album with enhanced color reproduction.',
          imagesPerSheet: 4,
          pricePerSheet: 75,
          folderId: 5,
          isRecommended: false,
          previewImages: [
            '/Matte  Glossy Album/Matte - Album - 1.jpg',
            '/Matte  Glossy Album/Matte - Album - 2.jpg',
            '/Matte  Glossy Album/Matte - Album - 3.jpg',
            '/Matte  Glossy Album/Matte - Album - 4.jpg',
          ],
        },
        {
          name: 'Canvera Album',
          albumType: 'Canvera',
          type: 'Premium',
          description: 'Luxury Canvera album with world-class printing quality.',
          imagesPerSheet: 3,
          pricePerSheet: 120,
          folderId: 6,
          isRecommended: false,
          previewImages: [
            '/Canvera Album/Canvera Album - 1.jpg',
            '/Canvera Album/Canvera Album - 2.jpg',
            '/Canvera Album/Canvera Album - 3.jpg',
          ],
        },
        {
          name: 'Flush Mount Album',
          albumType: 'Flush Mount',
          type: 'Flush Mount',
          description: 'Flush mount album with thick rigid lay-flat pages.',
          imagesPerSheet: 2,
          pricePerSheet: 150,
          folderId: 7,
          isRecommended: false,
          previewImages: [
            '/Flush Mount Album/Flush Mount Album -1.jpg',
            '/Flush Mount Album/Flush Mount Album -2.jpg',
            '/Flush Mount Album/Flush Mount Album -3.jpg',
            '/Flush Mount Album/Flush Mount Album -4.jpg',
            '/Flush Mount Album/Flush Mount Album -5.jpg',
            '/Flush Mount Album/Flush Mount Album -6.jpg',
          ],
        },
      ];
      await Album.insertMany(albums);
      console.log(`✅ Seeded ${albums.length} albums`);
    } else {
      console.log(`ℹ️ Albums already exist (${albumCount} found)`);
    }

    console.log('Seeding finished successfully.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

if (require.main === module) {
  seedDatabase();
}

export default seedDatabase;
