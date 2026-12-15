import crypto from 'crypto';
import http from 'http';
import path from 'path';
import app from '../src/app';
import { prisma, disconnectPrisma } from '../src/database/prisma';
import { env } from '../src/config/env';
import { calculateSheetsAndPrice } from '../src/utils/albumCalculation';
import { sanitizeFilename, validatePathWithinDirectory } from '../src/utils/security';
import { AppError } from '../src/utils/appError';
import { generateSecureOtp, hashVerificationCode, verifyCodeHash } from '../src/utils/otp';
import { normalizePhone, isValidPhone } from '../src/utils/sms';
import { PaymentService } from '../src/modules/payments/payment.service';

interface TestResult {
  name: string;
  category: 'Unit' | 'Security' | 'Integration' | 'E2E-DB';
  status: 'PASSED' | 'FAILED' | 'BLOCKED';
  details: string;
}

const results: TestResult[] = [];

function recordTest(
  name: string,
  category: TestResult['category'],
  fn: () => void | Promise<void>
) {
  return async () => {
    try {
      await fn();
      results.push({ name, category, status: 'PASSED', details: 'Assertion verified' });
    } catch (err: unknown) {
      const error = err as Error;
      results.push({ name, category, status: 'FAILED', details: error.message });
    }
  };
}

async function runTests() {
  console.log('🧪 Starting Automated Full-Stack Backend Verification Suite...\n');

  // --- UNIT TESTS ---

  await recordTest('Album Calculation - Standard Calculation', 'Unit', () => {
    const pricing = calculateSheetsAndPrice({
      totalImages: 20,
      imagesPerSheet: 4,
      pricePerSheet: 50,
    });
    if (!pricing || typeof pricing.totalPrice !== 'number' || pricing.totalPrice <= 0) {
      throw new Error(`Expected valid totalPrice, got ${JSON.stringify(pricing)}`);
    }
    if (pricing.sheets !== 5) {
      throw new Error(`Expected 5 sheets, got ${pricing.sheets}`);
    }
  })();

  await recordTest('AppError Class - Status Code & Operational Flag', 'Unit', () => {
    const err400 = new AppError('Bad request test', 400);
    const err404 = new AppError('Not found test', 404);
    const err500 = new AppError('Server error test', 500);

    if (err400.statusCode !== 400 || !err400.isOperational) {
      throw new Error('400 AppError misconfigured');
    }
    if (err404.statusCode !== 404 || !err404.isOperational) {
      throw new Error('404 AppError misconfigured');
    }
    if (err500.statusCode !== 500 || !err500.isOperational) {
      throw new Error('500 AppError misconfigured');
    }
  })();

  await recordTest('Cryptographic OTP - Generation & Scoped HMAC Hash', 'Unit', () => {
    const otp = generateSecureOtp();
    if (!/^\d{6}$/.test(otp)) {
      throw new Error(`Expected 6-digit OTP, got ${otp}`);
    }
    const hash = hashVerificationCode(otp, 'user@test.com', 'REGISTER_VERIFY');
    if (!verifyCodeHash(otp, hash, 'user@test.com', 'REGISTER_VERIFY')) {
      throw new Error('Valid OTP hash verification failed');
    }
    if (verifyCodeHash(otp, hash, 'user@test.com', 'PASSWORD_RESET')) {
      throw new Error('Cross-purpose OTP reuse was not blocked');
    }
    if (verifyCodeHash('000000', hash, 'user@test.com', 'REGISTER_VERIFY') && otp !== '000000') {
      throw new Error('Wrong OTP passed verification');
    }
  })();

  await recordTest('Phone E.164 Normalization & Validation', 'Unit', () => {
    if (normalizePhone('9876543210') !== '+919876543210') {
      throw new Error('10-digit Indian mobile normalization failed');
    }
    if (!isValidPhone('9876543210') || isValidPhone('123')) {
      throw new Error('Phone validation accuracy failed');
    }
  })();

  await recordTest('Razorpay HMAC-SHA256 Payment Signature Verification', 'Unit', () => {
    const orderId = 'order_Test123';
    const paymentId = 'pay_Test456';
    const secret = env.RAZORPAY_KEY_SECRET || 'test_secret';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (env.RAZORPAY_KEY_SECRET) {
      const verified = PaymentService.verifyPayment({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      });
      if (!verified.verified) {
        throw new Error('Valid Razorpay signature rejected');
      }

      let caughtTampered = false;
      try {
        PaymentService.verifyPayment({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: 'a'.repeat(64),
        });
      } catch {
        caughtTampered = true;
      }
      if (!caughtTampered) {
        throw new Error('Tampered Razorpay signature was accepted!');
      }
    }
  })();

  // --- SECURITY TESTS ---

  await recordTest('Security - Path Traversal Blocking (../ and ..\\)', 'Security', () => {
    const baseDir = path.resolve(process.cwd(), 'uploads');
    const safePath = validatePathWithinDirectory(path.join(baseDir, 'safe-folder'), baseDir);
    if (!safePath.startsWith(baseDir)) {
      throw new Error(`Safe path escaped directory: ${safePath}`);
    }

    let caught1 = false;
    try {
      validatePathWithinDirectory(path.resolve(baseDir, '../../etc/passwd'), baseDir);
    } catch {
      caught1 = true;
    }
    if (!caught1) throw new Error('Failed to block ../../etc/passwd');

    let caught2 = false;
    try {
      validatePathWithinDirectory(path.resolve(baseDir, '..\\..\\Windows\\System32'), baseDir);
    } catch {
      caught2 = true;
    }
    if (!caught2) throw new Error('Failed to block ..\\..\\Windows\\System32');
  })();

  await recordTest('Security - Filename Sanitization & Traversal Defense', 'Security', () => {
    const clean = sanitizeFilename('valid-photo_123.jpg');
    if (clean !== 'valid-photo_123.jpg') {
      throw new Error(`Sanitization corrupted valid filename: ${clean}`);
    }
    let caught = false;
    try {
      sanitizeFilename('..\\..\\malicious.jpg');
    } catch {
      caught = true;
    }
    if (!caught) throw new Error('Dangerous filename was not blocked');
  })();

  // --- HTTP & DATABASE E2E INTEGRATION TESTS ---

  const server = http.createServer(app);
  let baseUrl = '';

  await new Promise<void>((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      } else {
        reject(new Error('Failed to get server address'));
      }
    });
  });

  const testSuffix = Date.now();
  const user1Email = `qa_user1_${testSuffix}@studionest.test`;
  const user1Phone = `99${String(testSuffix).slice(-8)}`;
  const user2Email = `qa_user2_${testSuffix}@studionest.test`;
  const user2Phone = `98${String(testSuffix).slice(-8)}`;
  let createdProductId = '';
  let createdAlbumId = '';

  try {
    await recordTest('HTTP Integration - GET / & Security Headers + Rate Limiting', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/`);
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      if (!res.headers.get('x-content-type-options')) {
        throw new Error('Helmet security headers missing');
      }
      const apiRes = await fetch(`${baseUrl}/api/products`, {
        headers: { 'X-Forwarded-For': '127.0.0.1' },
      });
      if (!apiRes.headers.get('ratelimit-limit')) {
        throw new Error('Global API RateLimit headers missing');
      }
    })();

    await recordTest('HTTP Integration - Protected Endpoints Require JWT (401)', 'Integration', async () => {
      for (const route of ['/api/auth/users', '/api/orders', '/api/analytics', '/api/payment/order', '/api/album-orders']) {
        const method = route === '/api/payment/order' ? 'POST' : 'GET';
        const res = await fetch(`${baseUrl}${route}`, { method });
        if (res.status !== 401) {
          throw new Error(`Expected 401 on ${method} ${route}, got ${res.status}`);
        }
      }
    })();

    let user1Token = '';
    let user2Token = '';
    let devPhoneOtp = '';

    await recordTest('E2E-DB - Register Returns NO JWT & Sends OTP (Blocks Auto-Login)', 'E2E-DB', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'QA User One',
          email: user1Email,
          phone: user1Phone,
          password: 'Password@123',
          confirmPassword: 'Password@123',
        }),
      });
      const data: any = await res.json();
      if (res.status !== 201) throw new Error(`Register failed (${res.status}): ${JSON.stringify(data)}`);
      if (data.token) throw new Error('SECURITY VIOLATION: Register still returned a JWT token!');
      if (!data.requiresVerification) throw new Error('Expected requiresVerification=true');
      devPhoneOtp = data.devPreviewOtp?.phoneOtp || '';
    })();

    await recordTest('E2E-DB - Unverified Login Blocked With 403', 'E2E-DB', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Email, password: 'Password@123' }),
      });
      const data: any = await res.json();
      if (res.status !== 403 || !data.requiresVerification) {
        throw new Error(`Expected 403 unverified error, got ${res.status}: ${JSON.stringify(data)}`);
      }
    })();

    await recordTest('E2E-DB - Wrong OTP Rejected & Valid One-Time OTP Verified', 'E2E-DB', async () => {
      if (!devPhoneOtp) {
        // Real SMS gateway dispatched OTP; seed deterministic test OTP hash in DB for E2E API test
        const dbUser = await prisma.user.findUniqueOrThrow({ where: { email: user1Email } });
        devPhoneOtp = '654321';
        await prisma.verificationCode.updateMany({
          where: { userId: dbUser.id, channel: 'PHONE', consumedAt: null },
          data: { codeHash: hashVerificationCode(devPhoneOtp, normalizePhone(user1Phone), 'PHONE_VERIFY') },
        });
      }

      const wrongOtp = devPhoneOtp === '111111' ? '222222' : '111111';
      const badRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Phone, otp: wrongOtp, channel: 'PHONE' }),
      });
      if (badRes.status !== 400) throw new Error(`Expected 400 for wrong OTP, got ${badRes.status}`);

      const goodRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Phone, otp: devPhoneOtp, channel: 'PHONE' }),
      });
      const goodData: any = await goodRes.json();
      if (goodRes.status !== 200 || !goodData.isPhoneVerified) {
        throw new Error(`OTP verification failed: ${JSON.stringify(goodData)}`);
      }

      // Reuse of same OTP must fail
      const reuseRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Phone, otp: devPhoneOtp, channel: 'PHONE' }),
      });
      if (reuseRes.status !== 400) {
        throw new Error('OTP was accepted a second time (not one-time!)');
      }
    })();

    await recordTest('E2E-DB - Verified Login via Email & Phone Succeeds', 'E2E-DB', async () => {
      const resEmail = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Email, password: 'Password@123' }),
      });
      const emailData: any = await resEmail.json();
      if (resEmail.status !== 200 || !emailData.token) {
        throw new Error(`Email login failed: ${JSON.stringify(emailData)}`);
      }
      user1Token = emailData.token;

      const resPhone = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user1Phone, password: 'Password@123' }),
      });
      if (resPhone.status !== 200) {
        throw new Error(`Phone login failed with status ${resPhone.status}`);
      }
    })();

    await recordTest('E2E-DB - Product Review & Stock Atomic Deduction + Price Integrity', 'E2E-DB', async () => {
      const prod = await prisma.product.create({
        data: {
          name: `QA Camera ${testSuffix}`,
          description: 'Test product for stock & reviews',
          price: 500,
          category: 'Electronics',
          stock: 3,
          imageUrl: '/test.jpg',
        },
      });
      createdProductId = prod.id;

      // Add review
      const revRes = await fetch(`${baseUrl}/api/products/${prod.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Great studio quality!' }),
      });
      const revData: any = await revRes.json();
      if (revRes.status !== 201 || revData.numReviews !== 1 || Number(revData.ratings) !== 5) {
        throw new Error(`Review creation failed: ${JSON.stringify(revData)}`);
      }

      // Reject order exceeding stock (qty 5 > stock 3)
      const failOrder = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          items: [{ productId: prod.id, name: prod.name, price: 1, qty: 5 }],
          totalAmount: 5,
          address: { fullName: 'QA', street: 'S1', city: 'C1', postalCode: '110001', country: 'IN' },
          paymentId: `pay_fail_${testSuffix}`,
        }),
      });
      if (failOrder.status !== 400) {
        throw new Error(`Expected 400 on insufficient stock, got ${failOrder.status}`);
      }

      // Valid order qty 2 (tampered client price=1 must be ignored in favor of DB price=500 -> total=1000)
      const okOrder = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          items: [{ productId: prod.id, name: prod.name, price: 1, qty: 2 }],
          totalAmount: 2,
          address: { fullName: 'QA', street: 'S1', city: 'C1', postalCode: '110001', country: 'IN' },
          paymentId: `pay_ok_${testSuffix}`,
        }),
      });
      const orderJson: any = await okOrder.json();
      if (okOrder.status !== 201 || Number(orderJson.totalAmount) !== 1000) {
        throw new Error(`Server-side price integrity check failed: ${JSON.stringify(orderJson)}`);
      }

      const updatedProd = await prisma.product.findUnique({ where: { id: prod.id } });
      if (updatedProd?.stock !== 1) {
        throw new Error(`Expected remaining stock 1, got ${updatedProd?.stock}`);
      }

      // Verify GET /api/orders/:id returns full order details
      const detailRes = await fetch(`${baseUrl}/api/orders/${orderJson._id}`, {
        headers: { Authorization: `Bearer ${user1Token}` },
      });
      if (detailRes.status !== 200) {
        throw new Error(`GET /api/orders/:id failed with ${detailRes.status}`);
      }

      // Verify PUT /api/orders/:id/cancel cancels order and restores stock back to 3
      const cancelRes = await fetch(`${baseUrl}/api/orders/${orderJson._id}/cancel`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${user1Token}` },
      });
      const cancelledJson: any = await cancelRes.json();
      if (cancelRes.status !== 200 || cancelledJson.status !== 'cancelled') {
        throw new Error(`Order cancel failed: ${JSON.stringify(cancelledJson)}`);
      }
      const restoredProd = await prisma.product.findUnique({ where: { id: prod.id } });
      if (restoredProd?.stock !== 3) {
        throw new Error(`Expected stock restored to 3 after cancel, got ${restoredProd?.stock}`);
      }
    })();

    await recordTest('E2E-DB - Custom Studio Order (Non-Photo) & BigInt Serialization', 'E2E-DB', async () => {
      const studioRes = await fetch(`${baseUrl}/api/orders/document`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          serviceType: 'custom-mug',
          quantity: 2,
          totalPrice: 498,
          files: [{ originalName: 'art.png', size: 20480, mimetype: 'image/png', pages: 1 }],
          specifications: { variant: 'Classic White Ceramic Mug', notes: 'Happy Birthday' },
        }),
      });
      if (studioRes.status !== 201) {
        throw new Error(`Custom studio order failed: ${studioRes.status} ${await studioRes.text()}`);
      }

      const studioJson: any = await studioRes.json();
      const studioOrderId = studioJson.order?.id;

      const listRes = await fetch(`${baseUrl}/api/orders/document`, {
        headers: { Authorization: `Bearer ${user1Token}` },
      });
      const listJson: any = await listRes.json();
      if (listRes.status !== 200 || !Array.isArray(listJson) || listJson.length === 0) {
        throw new Error(`Listing studio orders failed (BigInt serialization check): ${listRes.status}`);
      }
      if (!studioOrderId) {
        throw new Error('Studio order response missing order.id');
      }
    })();

    await recordTest('E2E-DB - Album Order Persistence & IDOR Prevention', 'E2E-DB', async () => {
      const album = await prisma.album.create({
        data: {
          name: `QA Album ${testSuffix}`,
          albumType: `qa_album_${testSuffix}`,
          imagesPerSheet: 4,
          pricePerSheet: 100,
          previewImages: ['/dp.png'],
        },
      });
      createdAlbumId = album.id;

      // Create second user to verify IDOR blocks access
      const reg2 = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'QA User Two',
          email: user2Email,
          phone: user2Phone,
          password: 'Password@123',
          confirmPassword: 'Password@123',
        }),
      });
      const reg2Data: any = await reg2.json();
      let user2Otp = reg2Data.devPreviewOtp?.phoneOtp || '';
      if (!user2Otp) {
        const dbUser2 = await prisma.user.findUniqueOrThrow({ where: { email: user2Email } });
        user2Otp = '765432';
        await prisma.verificationCode.updateMany({
          where: { userId: dbUser2.id, channel: 'PHONE', consumedAt: null },
          data: { codeHash: hashVerificationCode(user2Otp, normalizePhone(user2Phone), 'PHONE_VERIFY') },
        });
      }
      await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user2Phone, otp: user2Otp, channel: 'PHONE' }),
      });
      const login2 = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user2Email, password: 'Password@123' }),
      });
      user2Token = ((await login2.json()) as any).token;

      const createAlbumOrderRes = await fetch(`${baseUrl}/api/album-orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          albumId: album.id,
          images: ['/uploads/1.jpg', '/uploads/2.jpg', '/uploads/3.jpg', '/uploads/4.jpg', '/uploads/5.jpg'],
        }),
      });
      const albumOrderJson: any = await createAlbumOrderRes.json();
      if (createAlbumOrderRes.status !== 201 || albumOrderJson.data.sheets !== 2) {
        throw new Error(`Album order creation failed: ${JSON.stringify(albumOrderJson)}`);
      }

      const orderId = albumOrderJson.data._id;
      const idorRes = await fetch(`${baseUrl}/api/album-orders/${orderId}`, {
        headers: { Authorization: `Bearer ${user2Token}` },
      });
      if (idorRes.status !== 403) {
        throw new Error(`IDOR vulnerability: User 2 got status ${idorRes.status} on User 1's album order`);
      }

      // Verify User 2 cannot see User 1's Shop Orders or Studio Orders
      const user2OrdersRes = await fetch(`${baseUrl}/api/orders/myorders`, {
        headers: { Authorization: `Bearer ${user2Token}` },
      });
      const user2Orders: any[] = (await user2OrdersRes.json()) as any[];
      if (user2Orders.length !== 0) {
        throw new Error(`Data isolation breach: User 2 saw ${user2Orders.length} shop orders`);
      }

      const user2StudioRes = await fetch(`${baseUrl}/api/orders/document`, {
        headers: { Authorization: `Bearer ${user2Token}` },
      });
      const user2StudioOrders: any[] = (await user2StudioRes.json()) as any[];
      if (user2StudioOrders.length !== 0) {
        throw new Error(`Data isolation breach: User 2 saw ${user2StudioOrders.length} studio orders`);
      }
    })();
  } finally {
    // Cleanup ephemeral QA records
    try {
      await prisma.user.deleteMany({ where: { email: { in: [user1Email, user2Email] } } });
      if (createdProductId) {
        await prisma.orderItem.deleteMany({ where: { productId: createdProductId } });
        await prisma.product.deleteMany({ where: { id: createdProductId } });
      }
      if (createdAlbumId) {
        await prisma.albumOrder.deleteMany({ where: { albumId: createdAlbumId } });
        await prisma.album.deleteMany({ where: { id: createdAlbumId } });
      }
    } catch (cleanupErr) {
      console.warn('QA cleanup warning:', cleanupErr);
    }

    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await disconnectPrisma();
  }

  console.log('\n========================================');
  console.log('       BACKEND QA TEST RESULTS          ');
  console.log('========================================');
  let passedCount = 0;
  let failedCount = 0;

  for (const r of results) {
    const icon = r.status === 'PASSED' ? '✅' : '❌';
    console.log(`${icon} [${r.category}] ${r.name}: ${r.status} (${r.details})`);
    if (r.status === 'PASSED') passedCount++;
    else failedCount++;
  }

  console.log('----------------------------------------');
  console.log(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${failedCount}`);
  console.log('========================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
