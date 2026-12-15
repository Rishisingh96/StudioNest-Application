import bcrypt from 'bcryptjs';
import { prisma, disconnectPrisma } from '../database/prisma';
import { Role } from '@prisma/client';

export const seedDatabase = async (): Promise<void> => {
  try {
    console.log('🌱 Starting database seeding with Prisma...');

    // 1. Seed Admin User (password comes from the ADMIN_PASSWORD environment variable)
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@rishi.com';
    const adminPassword = process.env.ADMIN_PASSWORD;
    const existingAdmin = await prisma.user.findUnique({
      where: { email: adminEmail },
    });

    if (existingAdmin) {
      if (!existingAdmin.isEmailVerified || !existingAdmin.isPhoneVerified) {
        await prisma.user.update({
          where: { id: existingAdmin.id },
          data: { isEmailVerified: true, isPhoneVerified: true },
        });
      }
      console.log('ℹ️ Admin user already exists');
    } else if (!adminPassword) {
      console.log('⚠️ ADMIN_PASSWORD not set, skipping admin user');
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPassword, salt);
      await prisma.user.create({
        data: {
          name: 'Admin User',
          email: adminEmail,
          password: hashedPassword,
          role: Role.ADMIN,
          isEmailVerified: true,
          isPhoneVerified: true,
        },
      });
      console.log(`✅ Admin user created (${adminEmail})`);
    }

    // 2. Seed Categories & Products
    const productCount = await prisma.product.count();
    if (productCount === 0) {
      // Create Categories
      const categories = ['Electronics', 'Furniture', 'Clothing'];
      const categoryMap = new Map<string, string>();

      for (const catName of categories) {
        const cat = await prisma.category.upsert({
          where: { name: catName },
          update: {},
          create: {
            name: catName,
            slug: catName.toLowerCase(),
            description: `${catName} category`,
          },
        });
        categoryMap.set(catName, cat.id);
      }

      const products = [
        {
          name: 'Wireless Noise-Cancelling Headphones',
          description: 'Immersive sound experience with advanced active noise cancellation.',
          price: 299.99,
          category: 'Electronics',
          categoryId: categoryMap.get('Electronics'),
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
          categoryId: categoryMap.get('Furniture'),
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
          categoryId: categoryMap.get('Electronics'),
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
          categoryId: categoryMap.get('Clothing'),
          stock: 50,
          imageUrl:
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
          ratings: 4.5,
          numReviews: 89,
        },
      ];

      for (const p of products) {
        await prisma.product.create({
          data: {
            name: p.name,
            description: p.description,
            price: p.price,
            category: p.category,
            categoryId: p.categoryId,
            stock: p.stock,
            imageUrl: p.imageUrl,
            ratings: p.ratings,
            numReviews: p.numReviews,
          },
        });
      }
      console.log(`✅ Seeded ${products.length} products`);
    } else {
      console.log(`ℹ️ Products already exist (${productCount} found)`);
    }

    // 3. Seed Albums
    const albumCount = await prisma.album.count();
    if (albumCount === 0) {
      const albums = [
        {
          name: 'Karizma Album',
          albumType: 'Karizma',
          imagesPerSheet: 3,
          pricePerSheet: 100,
          folderId: 1,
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
          imagesPerSheet: 6,
          pricePerSheet: 40,
          folderId: 2,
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
          imagesPerSheet: 4,
          pricePerSheet: 70,
          folderId: 3,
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
          imagesPerSheet: 4,
          pricePerSheet: 80,
          folderId: 4,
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
          imagesPerSheet: 4,
          pricePerSheet: 75,
          folderId: 5,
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
          imagesPerSheet: 3,
          pricePerSheet: 120,
          folderId: 6,
          previewImages: [
            '/Canvera Album/Canvera Album - 1.jpg',
            '/Canvera Album/Canvera Album - 2.jpg',
            '/Canvera Album/Canvera Album - 3.jpg',
          ],
        },
        {
          name: 'Flush Mount Album',
          albumType: 'Flush Mount',
          imagesPerSheet: 2,
          pricePerSheet: 150,
          folderId: 7,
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

      for (const a of albums) {
        await prisma.album.create({
          data: {
            name: a.name,
            albumType: a.albumType,
            imagesPerSheet: a.imagesPerSheet,
            pricePerSheet: a.pricePerSheet,
            folderId: a.folderId,
            previewImages: a.previewImages,
          },
        });
      }
      console.log(`✅ Seeded ${albums.length} albums`);
    } else {
      console.log(`ℹ️ Albums already exist (${albumCount} found)`);
    }

    console.log('✨ Database seeding finished successfully.');
  } catch (error) {
    console.error('❌ Seeding error:', error);
    throw error;
  } finally {
    await disconnectPrisma();
  }
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export default seedDatabase;
