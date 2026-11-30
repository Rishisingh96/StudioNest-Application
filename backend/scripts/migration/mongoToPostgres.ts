import { MongoClient } from 'mongodb';
import {
  Role,
  OrderStatus,
  StudioOrderStatus,
  StudioServiceType,
  PrintType,
  LaminationType,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../src/database/prisma';
import { env } from '../../src/config/env';

export interface MigrationSummary {
  startedAt: string;
  completedAt: string;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'BLOCKED';
  collections: {
    users: { extracted: number; imported: number; failed: number };
    categories: { extracted: number; imported: number; failed: number };
    products: { extracted: number; imported: number; failed: number };
    orders: { extracted: number; imported: number; failed: number };
    orderItems: { extracted: number; imported: number; failed: number };
    studioOrders: { extracted: number; imported: number; failed: number };
    studioFiles: { extracted: number; imported: number; failed: number };
    studioPhotos: { extracted: number; imported: number; failed: number };
    albums: { extracted: number; imported: number; failed: number };
    albumOrders: { extracted: number; imported: number; failed: number };
    reviews: { extracted: number; imported: number; failed: number };
  };
  errors: string[];
}

export async function runMongoToPostgresMigration(
  mongoUri: string = env.MONGO_URI
): Promise<MigrationSummary> {
  const summary: MigrationSummary = {
    startedAt: new Date().toISOString(),
    completedAt: '',
    status: 'SUCCESS',
    collections: {
      users: { extracted: 0, imported: 0, failed: 0 },
      categories: { extracted: 0, imported: 0, failed: 0 },
      products: { extracted: 0, imported: 0, failed: 0 },
      orders: { extracted: 0, imported: 0, failed: 0 },
      orderItems: { extracted: 0, imported: 0, failed: 0 },
      studioOrders: { extracted: 0, imported: 0, failed: 0 },
      studioFiles: { extracted: 0, imported: 0, failed: 0 },
      studioPhotos: { extracted: 0, imported: 0, failed: 0 },
      albums: { extracted: 0, imported: 0, failed: 0 },
      albumOrders: { extracted: 0, imported: 0, failed: 0 },
      reviews: { extracted: 0, imported: 0, failed: 0 },
    },
    errors: [],
  };

  console.log('=====================================================');
  console.log('   STUDIONEST: MONGODB TO POSTGRESQL ETL MIGRATION   ');
  console.log('=====================================================');

  let mongoClient: MongoClient | null = null;

  try {
    console.log('[ETL Stage A: Connecting to MongoDB source...]');
    mongoClient = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
    await mongoClient.connect();
    const db = mongoClient.db();
    console.log('✅ Connected to MongoDB source successfully.');

    // -------------------------------------------------------------------------
    // 1. MIGRATE USERS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 1: Migrating Users...]');
    const rawUsers = await db.collection('users').find({}).toArray();
    summary.collections.users.extracted = rawUsers.length;

    for (const u of rawUsers) {
      try {
        const id = u._id.toString();
        const email = String(u.email || '').toLowerCase().trim();
        if (!email) {
          throw new Error(`User ${id} has no email address`);
        }

        await prisma.user.upsert({
          where: { email },
          update: {},
          create: {
            id,
            name: u.name || 'Studio Customer',
            email,
            password: u.password, // Preserves exact bcrypt hash verbatim!
            role: String(u.role).toLowerCase() === 'admin' ? Role.ADMIN : Role.CUSTOMER,
            createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
            updatedAt: u.updatedAt ? new Date(u.updatedAt) : new Date(),
          },
        });
        summary.collections.users.imported++;
      } catch (err: unknown) {
        summary.collections.users.failed++;
        const msg = `User import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 2. MIGRATE CATEGORIES & PRODUCTS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 2: Migrating Products & Categories...]');
    const rawProducts = await db.collection('products').find({}).toArray();
    summary.collections.products.extracted = rawProducts.length;

    // Distinct categories to populate categories table
    const distinctCategories = Array.from(
      new Set(rawProducts.map((p) => String(p.category || 'General').trim()))
    );

    for (const catName of distinctCategories) {
      const slug = catName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      try {
        await prisma.category.upsert({
          where: { name: catName },
          update: {},
          create: {
            name: catName,
            slug: slug || 'general',
            description: `${catName} category products`,
          },
        });
        summary.collections.categories.imported++;
      } catch (err: unknown) {
        summary.collections.categories.failed++;
      }
    }

    for (const p of rawProducts) {
      try {
        const id = p._id.toString();
        const priceNum = Number(p.price || 0);
        const stockNum = Number(p.stock || 0);
        const ratingsNum = Number(p.ratings || 0);

        const categoryRecord = await prisma.category.findUnique({
          where: { name: String(p.category || 'General').trim() },
        });

        await prisma.product.upsert({
          where: { id },
          update: {},
          create: {
            id,
            name: p.name || 'Untitled Product',
            description: p.description || '',
            price: new Decimal(priceNum.toFixed(2)),
            category: p.category || 'General',
            categoryId: categoryRecord?.id || null,
            stock: stockNum >= 0 ? stockNum : 0,
            imageUrl: p.imageUrl || '',
            ratings: new Decimal(ratingsNum.toFixed(2)),
            numReviews: Number(p.numReviews || 0),
            createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
            updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          },
        });
        summary.collections.products.imported++;
      } catch (err: unknown) {
        summary.collections.products.failed++;
        const msg = `Product ${p._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 3. MIGRATE ALBUMS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 3: Migrating Albums...]');
    const rawAlbums = await db.collection('albums').find({}).toArray();
    summary.collections.albums.extracted = rawAlbums.length;

    for (const a of rawAlbums) {
      try {
        const id = a._id.toString();
        const pricePerSheetNum = Number(a.pricePerSheet || 0);

        await prisma.album.upsert({
          where: { id },
          update: {},
          create: {
            id,
            name: a.name || 'Custom Album',
            type: a.type || null,
            albumType: a.albumType || null,
            description: a.description || '',
            imagesPerSheet: Number(a.imagesPerSheet || 2),
            pricePerSheet: new Decimal(pricePerSheetNum.toFixed(2)),
            isRecommended: Boolean(a.isRecommended),
            folderId: typeof a.folderId === 'number' ? a.folderId : null,
            previewImages: Array.isArray(a.previewImages) ? a.previewImages : [],
            sampleImages: Array.isArray(a.sampleImages) ? a.sampleImages : [],
            images: Array.isArray(a.images) ? a.images : [],
            createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
            updatedAt: a.updatedAt ? new Date(a.updatedAt) : new Date(),
          },
        });
        summary.collections.albums.imported++;
      } catch (err: unknown) {
        summary.collections.albums.failed++;
        const msg = `Album ${a._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 4. MIGRATE RETAIL ORDERS & ORDER ITEMS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 4: Migrating Retail Orders & Line Items...]');
    const rawOrders = await db.collection('orders').find({}).toArray();
    summary.collections.orders.extracted = rawOrders.length;

    for (const o of rawOrders) {
      try {
        const orderId = o._id.toString();
        const userId = o.userId ? o.userId.toString() : null;

        // Check user existence
        const userExists = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
        if (!userExists) {
          throw new Error(`Orphan order ${orderId}: user ${userId} does not exist in target`);
        }

        const totalAmountNum = Number(o.totalAmount || 0);

        let orderStatus: OrderStatus = OrderStatus.PENDING;
        const rawStatus = String(o.status || '').toLowerCase();
        if (rawStatus === 'shipped') orderStatus = OrderStatus.SHIPPED;
        else if (rawStatus === 'delivered') orderStatus = OrderStatus.DELIVERED;
        else if (rawStatus === 'cancelled') orderStatus = OrderStatus.CANCELLED;

        const shippingFullName = o.address?.fullName || o.shippingAddress?.fullName || userExists.name;
        const shippingStreet = o.address?.street || o.shippingAddress?.street || 'N/A';
        const shippingCity = o.address?.city || o.shippingAddress?.city || 'N/A';
        const shippingPostalCode = o.address?.postalCode || o.shippingAddress?.postalCode || 'N/A';
        const shippingCountry = o.address?.country || o.shippingAddress?.country || 'N/A';

        await prisma.$transaction(async (tx) => {
          await tx.order.upsert({
            where: { id: orderId },
            update: {},
            create: {
              id: orderId,
              userId: userExists.id,
              totalAmount: new Decimal(totalAmountNum.toFixed(2)),
              status: orderStatus,
              paymentId: o.paymentId || null,
              shippingFullName,
              shippingStreet,
              shippingCity,
              shippingPostalCode,
              shippingCountry,
              createdAt: o.createdAt ? new Date(o.createdAt) : new Date(),
              updatedAt: o.updatedAt ? new Date(o.updatedAt) : new Date(),
            },
          });

          // Unnest order items
          if (Array.isArray(o.items)) {
            for (const item of o.items) {
              const productId = item.productId?.toString();
              const product = productId
                ? await tx.product.findUnique({ where: { id: productId } })
                : null;

              if (product) {
                const itemPrice = Number(item.price || product.price);
                await tx.orderItem.create({
                  data: {
                    orderId,
                    productId: product.id,
                    qty: Number(item.qty || 1),
                    price: new Decimal(itemPrice.toFixed(2)),
                  },
                });
                summary.collections.orderItems.imported++;
              }
            }
          }
        });
        summary.collections.orders.imported++;
      } catch (err: unknown) {
        summary.collections.orders.failed++;
        const msg = `Order ${o._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 5. MIGRATE STUDIO ORDERS, FILES, PHOTOS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 5: Migrating Studio Orders, Files & Photos...]');
    const rawStudioOrders = await db.collection('studioorders').find({}).toArray();
    summary.collections.studioOrders.extracted = rawStudioOrders.length;

    for (const s of rawStudioOrders) {
      try {
        const studioOrderId = s._id.toString();
        const userId = s.userId ? s.userId.toString() : null;
        const userExists = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;

        if (!userExists) {
          throw new Error(`Orphan studio order ${studioOrderId}: user ${userId} does not exist`);
        }

        let serviceType: StudioServiceType = StudioServiceType.NOTES_PRINTING;
        const rawService = String(s.serviceType || '').toLowerCase();
        if (rawService === 'photocopy') serviceType = StudioServiceType.PHOTOCOPY;
        else if (rawService === 'lamination') serviceType = StudioServiceType.LAMINATION;
        else if (rawService === 'photo-printing') serviceType = StudioServiceType.PHOTO_PRINTING;

        let status: StudioOrderStatus = StudioOrderStatus.PENDING;
        const rawStatus = String(s.status || '').toLowerCase();
        if (rawStatus === 'processing') status = StudioOrderStatus.PROCESSING;
        else if (rawStatus === 'completed') status = StudioOrderStatus.COMPLETED;
        else if (rawStatus === 'cancelled') status = StudioOrderStatus.CANCELLED;

        const printType: PrintType | null =
          s.printType === 'bw' ? PrintType.BW : s.printType === 'color' ? PrintType.COLOR : null;

        const laminationType: LaminationType | null =
          s.laminationType === 'glossy'
            ? LaminationType.GLOSSY
            : s.laminationType === 'matte'
            ? LaminationType.MATTE
            : null;

        const totalPriceNum = Number(s.totalPrice || 0);

        await prisma.$transaction(async (tx) => {
          await tx.studioOrder.upsert({
            where: { id: studioOrderId },
            update: {},
            create: {
              id: studioOrderId,
              userId: userExists.id,
              serviceType,
              printType,
              totalPages: Number(s.totalPages || 0),
              quantity: Number(s.quantity || 0),
              laminationType,
              totalPrice: new Decimal(totalPriceNum.toFixed(2)),
              status,
              orderDateTime: s.orderDateTime ? new Date(s.orderDateTime) : new Date(),
              createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
              updatedAt: s.updatedAt ? new Date(s.updatedAt) : new Date(),
            },
          });

          // Unnest files
          if (Array.isArray(s.files)) {
            for (const f of s.files) {
              await tx.studioOrderFile.create({
                data: {
                  studioOrderId,
                  originalName: f.originalName || '',
                  filename: f.filename || '',
                  path: f.path || '',
                  size: BigInt(f.size || 0),
                  mimetype: f.mimetype || '',
                  pages: Number(f.pages || 0),
                  pdfUrl: f.pdfUrl || '',
                  imageUrl: f.imageUrl || '',
                  publicId: f.publicId || '',
                },
              });
              summary.collections.studioFiles.imported++;
            }
          }

          // Unnest photos
          if (Array.isArray(s.photos)) {
            for (const ph of s.photos) {
              const photoPrice = Number(ph.price || 0);
              await tx.studioOrderPhoto.create({
                data: {
                  studioOrderId,
                  size: ph.size || '4x6',
                  combo: ph.combo || '',
                  quantity: Number(ph.quantity || 1),
                  price: new Decimal(photoPrice.toFixed(2)),
                  fileName: ph.fileName || '',
                },
              });
              summary.collections.studioPhotos.imported++;
            }
          }
        });
        summary.collections.studioOrders.imported++;
      } catch (err: unknown) {
        summary.collections.studioOrders.failed++;
        const msg = `StudioOrder ${s._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 6. MIGRATE ALBUM ORDERS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 6: Migrating Album Orders...]');
    const rawAlbumOrders = await db.collection('albumorders').find({}).toArray();
    summary.collections.albumOrders.extracted = rawAlbumOrders.length;

    for (const ao of rawAlbumOrders) {
      try {
        const id = ao._id.toString();
        const albumId = ao.albumId?.toString();
        const albumExists = albumId
          ? await prisma.album.findUnique({ where: { id: albumId } })
          : null;

        if (!albumExists) {
          throw new Error(`Orphan album order ${id}: album ${albumId} does not exist`);
        }

        const userId = ao.userId ? ao.userId.toString() : null;
        const userExists = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;

        const pricePerSheetNum = Number(ao.pricePerSheet || albumExists.pricePerSheet);
        const totalPriceNum = Number(ao.totalPrice || 0);

        await prisma.albumOrder.upsert({
          where: { id },
          update: {},
          create: {
            id,
            userId: userExists ? userExists.id : null,
            albumId: albumExists.id,
            images: Array.isArray(ao.images) ? ao.images : [],
            totalImages: Number(ao.totalImages || 0),
            sheets: Number(ao.sheets || 0),
            pricePerSheet: new Decimal(pricePerSheetNum.toFixed(2)),
            totalPrice: new Decimal(totalPriceNum.toFixed(2)),
            status: StudioOrderStatus.PENDING,
            createdAt: ao.createdAt ? new Date(ao.createdAt) : new Date(),
            updatedAt: ao.updatedAt ? new Date(ao.updatedAt) : new Date(),
          },
        });
        summary.collections.albumOrders.imported++;
      } catch (err: unknown) {
        summary.collections.albumOrders.failed++;
        const msg = `AlbumOrder ${ao._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

    // -------------------------------------------------------------------------
    // 7. MIGRATE REVIEWS
    // -------------------------------------------------------------------------
    console.log('\n[ETL Step 7: Migrating Reviews...]');
    const rawReviews = await db.collection('reviews').find({}).toArray();
    summary.collections.reviews.extracted = rawReviews.length;

    for (const r of rawReviews) {
      try {
        const id = r._id.toString();
        const productId = r.productId?.toString();
        const userId = r.userId?.toString();

        const productExists = productId ? await prisma.product.findUnique({ where: { id: productId } }) : null;
        const userExists = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;

        if (!productExists || !userExists) {
          throw new Error(`Review ${id} references non-existent product or user`);
        }

        await prisma.review.upsert({
          where: { id },
          update: {},
          create: {
            id,
            productId: productExists.id,
            userId: userExists.id,
            name: r.name || userExists.name,
            rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
            comment: r.comment || '',
            createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
            updatedAt: r.updatedAt ? new Date(r.updatedAt) : new Date(),
          },
        });
        summary.collections.reviews.imported++;
      } catch (err: unknown) {
        summary.collections.reviews.failed++;
        const msg = `Review ${r._id} import error: ${(err as Error).message}`;
        console.error(`❌ ${msg}`);
        summary.errors.push(msg);
      }
    }

  } catch (error: unknown) {
    summary.status = 'BLOCKED';
    const err = error as Error;
    console.error(`🚨 Fatal ETL Migration Error: ${err.message}`);
    summary.errors.push(err.message);
  } finally {
    if (mongoClient) {
      await mongoClient.close();
      console.log('\n[Database] MongoDB connection closed.');
    }
    summary.completedAt = new Date().toISOString();
  }

  console.log('\n=====================================================');
  console.log('              ETL MIGRATION SUMMARY                  ');
  console.log('=====================================================');
  console.log(`Status: ${summary.status}`);
  console.log(`Users: ${summary.collections.users.imported}/${summary.collections.users.extracted}`);
  console.log(`Products: ${summary.collections.products.imported}/${summary.collections.products.extracted}`);
  console.log(`Orders: ${summary.collections.orders.imported}/${summary.collections.orders.extracted}`);
  console.log(`Studio Orders: ${summary.collections.studioOrders.imported}/${summary.collections.studioOrders.extracted}`);
  console.log(`Albums: ${summary.collections.albums.imported}/${summary.collections.albums.extracted}`);
  console.log(`Album Orders: ${summary.collections.albumOrders.imported}/${summary.collections.albumOrders.extracted}`);
  console.log(`Reviews: ${summary.collections.reviews.imported}/${summary.collections.reviews.extracted}`);
  console.log(`Errors Encountered: ${summary.errors.length}`);
  console.log('=====================================================\n');

  return summary;
}

if (require.main === module) {
  runMongoToPostgresMigration().catch(console.error);
}
