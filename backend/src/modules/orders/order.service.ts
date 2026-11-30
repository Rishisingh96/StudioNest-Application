import { Order, IOrderDocument } from '../../models/order.model';
import { CreateOrderDTO, UpdateOrderStatusDTO } from './order.dto';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import { sendEmail } from '../../utils/email';

export class OrderService {
  static async createOrder(
    userId: string,
    userEmail: string,
    userName: string,
    dto: CreateOrderDTO
  ): Promise<IOrderDocument> {
    const { items, totalAmount, address, paymentId } = dto;

    if (!items || items.length === 0) {
      throw new BadRequestError('No order items');
    }

    const order = new Order({
      userId,
      items,
      totalAmount,
      address,
      paymentId: paymentId || 'MOCK_PAYMENT_' + Date.now(),
    });

    const createdOrder = await order.save();

    // Send confirmation email
    const message = `
      <h2>Order Confirmation</h2>
      <p>Hello ${userName},</p>
      <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
      <p>Total Amount Paid: $${Number(totalAmount).toFixed(2)}</p>
      <p>It will be shipped to: ${address?.street || ''}, ${address?.city || ''}</p>
      <p>Thank you for shopping with StudioNest!</p>
    `;

    try {
      await sendEmail({
        email: userEmail,
        subject: 'StudioNest - Order Confirmation',
        message,
      });
    } catch (mailError) {
      console.warn('Failed to send order confirmation email:', mailError);
    }

    return createdOrder;
  }

  static async getMyOrders(userId: string): Promise<IOrderDocument[]> {
    return Order.find({ userId });
  }

  static async getAllOrders(): Promise<IOrderDocument[]> {
    return Order.find({}).populate('userId', 'id name email');
  }

  static async updateOrderStatus(orderId: string, dto: UpdateOrderStatusDTO): Promise<IOrderDocument> {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (dto.status) {
      order.status = dto.status;
    }

    return order.save();
  }
}
