import {
  CreatePaymentOrderDTO,
  PaymentOrderResponseDTO,
  VerifyPaymentDTO,
  VerifyPaymentResponseDTO,
  CompletePaymentResponseDTO,
} from './payment.dto';
import { BadRequestError } from '../../utils/appError';

export class PaymentService {
  private static generateQRCode(amount: number, orderId: string): string {
    const upiUri = encodeURIComponent(
      `UPI://pay?pa=admin@rishi.com&pn=StudioNest&am=${amount}&cu=INR&tn=${orderId}`
    );
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${upiUri}`;
  }

  static createPaymentOrder(dto: CreatePaymentOrderDTO): PaymentOrderResponseDTO {
    const amount = Number(dto.amount);
    if (isNaN(amount) || amount <= 0) {
      throw new BadRequestError('Invalid payment amount');
    }

    const orderId = 'ORDER_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    const qrCodeUrl = this.generateQRCode(amount, orderId);

    return {
      id: orderId,
      amount,
      currency: 'INR',
      qr_code_url: qrCodeUrl,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
  }

  static verifyPayment(dto: VerifyPaymentDTO): VerifyPaymentResponseDTO {
    const { orderId, amount = 0 } = dto;
    if (!orderId) {
      throw new BadRequestError('orderId is required for verification');
    }

    const paymentId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

    return {
      message: 'Payment verified successfully',
      payment_id: paymentId,
      order_id: orderId,
      status: 'success',
      amount: Number(amount),
      paid_at: new Date().toISOString(),
    };
  }

  static completePayment(orderId: string): CompletePaymentResponseDTO {
    if (!orderId) {
      throw new BadRequestError('orderId is required');
    }

    const paymentId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

    return {
      message: 'Payment completed successfully',
      payment_id: paymentId,
      order_id: orderId,
      status: 'completed',
      paid_at: new Date().toISOString(),
    };
  }
}
