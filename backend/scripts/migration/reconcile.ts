import { MongoClient } from 'mongodb';
import { prisma } from '../../src/database/prisma';
import { env } from '../../src/config/env';

export interface ReconciliationReport {
  timestamp: string;
  mongodbConnected: boolean;
  postgresConnected: boolean;
  comparisons: {
    entity: string;
    mongoCount: number;
    postgresCount: number;
    matches: boolean;
    difference: number;
  }[];
  financials: {
    mongoRevenue: number;
    postgresRevenue: number;
    matches: boolean;
    difference: number;
  };
  overallStatus: 'MATCHED' | 'DISCREPANCY' | 'BLOCKED';
}

export async function runReconciliation(
  mongoUri: string = env.MONGO_URI
): Promise<ReconciliationReport> {
  const report: ReconciliationReport = {
    timestamp: new Date().toISOString(),
    mongodbConnected: false,
    postgresConnected: false,
    comparisons: [],
    financials: {
      mongoRevenue: 0,
      postgresRevenue: 0,
      matches: false,
      difference: 0,
    },
    overallStatus: 'MATCHED',
  };

  console.log('=====================================================');
  console.log('       STUDIONEST DATA RECONCILIATION AUDIT          ');
  console.log('=====================================================');

  let mongoClient: MongoClient | null = null;

  try {
    mongoClient = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 4000 });
    await mongoClient.connect();
    report.mongodbConnected = true;
    const db = mongoClient.db();

    // Check PostgreSQL
    await prisma.$queryRaw`SELECT 1`;
    report.postgresConnected = true;

    // 1. Users count
    const [mongoUsers, pgUsers] = await Promise.all([
      db.collection('users').countDocuments({}),
      prisma.user.count(),
    ]);
    report.comparisons.push({
      entity: 'Users',
      mongoCount: mongoUsers,
      postgresCount: pgUsers,
      matches: mongoUsers === pgUsers,
      difference: pgUsers - mongoUsers,
    });

    // 2. Products count
    const [mongoProducts, pgProducts] = await Promise.all([
      db.collection('products').countDocuments({}),
      prisma.product.count(),
    ]);
    report.comparisons.push({
      entity: 'Products',
      mongoCount: mongoProducts,
      postgresCount: pgProducts,
      matches: mongoProducts === pgProducts,
      difference: pgProducts - mongoProducts,
    });

    // 3. Orders count
    const [mongoOrders, pgOrders] = await Promise.all([
      db.collection('orders').countDocuments({}),
      prisma.order.count(),
    ]);
    report.comparisons.push({
      entity: 'Orders',
      mongoCount: mongoOrders,
      postgresCount: pgOrders,
      matches: mongoOrders === pgOrders,
      difference: pgOrders - mongoOrders,
    });

    // 4. Albums count
    const [mongoAlbums, pgAlbums] = await Promise.all([
      db.collection('albums').countDocuments({}),
      prisma.album.count(),
    ]);
    report.comparisons.push({
      entity: 'Albums',
      mongoCount: mongoAlbums,
      postgresCount: pgAlbums,
      matches: mongoAlbums === pgAlbums,
      difference: pgAlbums - mongoAlbums,
    });

    // 5. Studio Orders count
    const [mongoStudio, pgStudio] = await Promise.all([
      db.collection('studioorders').countDocuments({}),
      prisma.studioOrder.count(),
    ]);
    report.comparisons.push({
      entity: 'StudioOrders',
      mongoCount: mongoStudio,
      postgresCount: pgStudio,
      matches: mongoStudio === pgStudio,
      difference: pgStudio - mongoStudio,
    });

    // 6. Album Orders count
    const [mongoAlbumOrders, pgAlbumOrders] = await Promise.all([
      db.collection('albumorders').countDocuments({}),
      prisma.albumOrder.count(),
    ]);
    report.comparisons.push({
      entity: 'AlbumOrders',
      mongoCount: mongoAlbumOrders,
      postgresCount: pgAlbumOrders,
      matches: mongoAlbumOrders === pgAlbumOrders,
      difference: pgAlbumOrders - mongoAlbumOrders,
    });

    // 7. Reviews count
    const [mongoReviews, pgReviews] = await Promise.all([
      db.collection('reviews').countDocuments({}),
      prisma.review.count(),
    ]);
    report.comparisons.push({
      entity: 'Reviews',
      mongoCount: mongoReviews,
      postgresCount: pgReviews,
      matches: mongoReviews === pgReviews,
      difference: pgReviews - mongoReviews,
    });

    // Financial Reconciliation
    const mongoRevAgg = await db.collection('orders').aggregate<{ _id: null; total: number }>([
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]).toArray();
    const mongoRevenue = mongoRevAgg.length > 0 ? Number(mongoRevAgg[0].total) : 0;

    const pgRevAgg = await prisma.order.aggregate({
      _sum: { totalAmount: true },
    });
    const pgRevenue = pgRevAgg._sum.totalAmount ? Number(pgRevAgg._sum.totalAmount) : 0;

    report.financials = {
      mongoRevenue,
      postgresRevenue: pgRevenue,
      matches: Math.abs(mongoRevenue - pgRevenue) < 0.01,
      difference: pgRevenue - mongoRevenue,
    };

    const hasCountMismatch = report.comparisons.some((c) => !c.matches);
    const hasFinancialMismatch = !report.financials.matches;

    if (hasCountMismatch || hasFinancialMismatch) {
      report.overallStatus = 'DISCREPANCY';
    } else {
      report.overallStatus = 'MATCHED';
    }

  } catch (error: unknown) {
    report.overallStatus = 'BLOCKED';
    console.warn(`[Reconciliation Notice] ${((error as Error).message)}`);
  } finally {
    if (mongoClient) {
      await mongoClient.close();
    }
  }

  console.log(`Reconciliation Result: ${report.overallStatus}`);
  for (const c of report.comparisons) {
    const icon = c.matches ? '✅' : '❌';
    console.log(`${icon} ${c.entity}: Mongo=${c.mongoCount} | PG=${c.postgresCount}`);
  }
  return report;
}

if (require.main === module) {
  runReconciliation().catch(console.error);
}
