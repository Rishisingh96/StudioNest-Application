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
import { BadRequestError, NotFoundError } from '../../utils/appError';

export class PaymentService {
  private static getRazorpayClient(): Razorpay {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new BadRequestError('Razorpay credentials are not configured on the server');
    }
    return new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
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

    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `sn_${Date.now()}`,
    });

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
}
