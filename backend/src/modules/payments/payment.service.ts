import crypto from 'crypto';
import Razorpay from 'razorpay';
import { prisma } from '../../database/prisma';
import { env } from '../../config/env';
import {
  CreatePaymentOrderDTO,
  PaymentOrderResponseDTO,
  VerifyPaymentDTO,
  VerifyPaymentResponseDTO,
} from './payment.dto';
import { AppError, BadRequestError, NotFoundError } from '../../utils/appError';

export class PaymentService {
  private static isPlaceholderKey(val?: string): boolean {
    if (!val) return true;
    const trimmed = val.trim().toLowerCase();
    return (
      !trimmed ||
      trimmed.includes('your_') ||
      trimmed.includes('placeholder') ||
      trimmed === 'rzp_test_xxxx'
    );
  }

  private static getRazorpayClient(): Razorpay {
    if (this.isPlaceholderKey(env.RAZORPAY_KEY_ID) || this.isPlaceholderKey(env.RAZORPAY_KEY_SECRET)) {
      throw new BadRequestError(
        'Razorpay API keys are not configured in backend/.env. Please add valid Razorpay Test keys or use Cash on Delivery (COD).'
      );
    }
    return new Razorpay({
      key_id: env.RAZORPAY_KEY_ID!,
      key_secret: env.RAZORPAY_KEY_SECRET!,
    });
  }

  static async createPaymentOrder(dto: CreatePaymentOrderDTO): Promise<PaymentOrderResponseDTO> {
    let totalRupees = Number(dto.amount || 0);

    // Compute authoritative amount from DB if line items are passed
    if (Array.isArray(dto.items) && dto.items.length > 0) {
      const productIds = Array.from(new Set(dto.items.map((item) => item.productId)));
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      totalRupees = 0;
      for (const item of dto.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundError(`Product not found: ${item.productId}`);
        }
        const qty = Number(item.qty);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw new BadRequestError('Invalid cart quantity');
        }
        if (product.stock < qty) {
          throw new BadRequestError(`Insufficient stock for "${product.name}"`);
        }
        totalRupees += Number(product.price) * qty;
      }
    }

    if (!Number.isFinite(totalRupees) || totalRupees <= 0) {
      throw new BadRequestError('Invalid payment amount');
    }

    const amountPaise = Math.round(totalRupees * 100);
    const razorpay = this.getRazorpayClient();

    let rzpOrder;
    try {
      rzpOrder = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `sn_${Date.now()}`,
      });
    } catch (err: unknown) {
      const sdkErr = err as { statusCode?: number; error?: { description?: string } };
      const desc = sdkErr?.error?.description || '';
      if (sdkErr?.statusCode === 401 || desc.toLowerCase().includes('authentication failed')) {
        throw new BadRequestError(
          'Razorpay authentication failed — check RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in backend/.env (or use Cash on Delivery).'
        );
      }
      throw new AppError(
        desc ? `Razorpay error: ${desc}` : 'Failed to initialize Razorpay payment order',
        sdkErr?.statusCode && sdkErr.statusCode >= 400 && sdkErr.statusCode < 500 ? sdkErr.statusCode : 502
      );
    }

    return {
      id: rzpOrder.id,
      amount: totalRupees,
      amount_paise: Number(rzpOrder.amount),
      currency: rzpOrder.currency || 'INR',
      key_id: env.RAZORPAY_KEY_ID || '',
      status: rzpOrder.status || 'created',
      created_at: new Date().toISOString(),
    };
  }

  static verifyPayment(dto: VerifyPaymentDTO): VerifyPaymentResponseDTO {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = dto;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new BadRequestError(
        'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required'
      );
    }

    if (!env.RAZORPAY_KEY_SECRET) {
      throw new BadRequestError('Razorpay key secret is not configured');
    }

    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'hex');
    const providedBuf = Buffer.from(razorpay_signature, 'hex');

    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      throw new BadRequestError('Payment signature verification failed');
    }

    return {
      message: 'Payment signature verified successfully',
      verified: true,
      payment_id: razorpay_payment_id,
      order_id: razorpay_order_id,
      razorpay_signature,
      status: 'paid',
      paid_at: new Date().toISOString(),
    };
  }

  static async checkRazorpayHealth(): Promise<{
    ok: boolean;
    configured: boolean;
    authenticated: boolean;
    mode: 'test' | 'live' | 'unconfigured';
    keyHint: string | null;
    message: string;
    checkedAt: string;
  }> {
    const checkedAt = new Date().toISOString();
    const keyId = env.RAZORPAY_KEY_ID?.trim() || '';
    const keySecret = env.RAZORPAY_KEY_SECRET?.trim() || '';

    if (this.isPlaceholderKey(keyId) || this.isPlaceholderKey(keySecret)) {
      return {
        ok: false,
        configured: false,
        authenticated: false,
        mode: 'unconfigured',
        keyHint: null,
        message: 'Razorpay API keys are not configured in backend/.env',
        checkedAt,
      };
    }

    const mode: 'test' | 'live' | 'unconfigured' = keyId.startsWith('rzp_live_')
      ? 'live'
      : keyId.startsWith('rzp_test_')
      ? 'test'
      : 'unconfigured';
    const keyHint = keyId.length > 10 ? `${keyId.slice(0, 9)}***${keyId.slice(-3)}` : '***';

    try {
      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
      // Lightweight read-only API call to verify live Razorpay authentication
      await razorpay.orders.all({ count: 1 });

      return {
        ok: true,
        configured: true,
        authenticated: true,
        mode,
        keyHint,
        message: `Razorpay connected & authenticated successfully (${mode} mode).`,
        checkedAt,
      };
    } catch (err: unknown) {
      const sdkErr = err as { statusCode?: number; error?: { description?: string } };
      const desc = sdkErr?.error?.description || 'Failed to connect to Razorpay API';
      return {
        ok: false,
        configured: true,
        authenticated: false,
        mode,
        keyHint,
        message: `Razorpay authentication failed: ${desc}`,
        checkedAt,
      };
    }
  }
}
