export interface CreatePaymentOrderDTO {
  amount?: number;
  items?: Array<{ productId: string; qty: number }>;
}

export interface PaymentOrderResponseDTO {
  id: string;
  amount: number;
  amount_paise: number;
  currency: string;
  key_id: string;
  status: string;
  created_at: string;
}

export interface VerifyPaymentDTO {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyPaymentResponseDTO {
  message: string;
  verified: boolean;
  payment_id: string;
  order_id: string;
  razorpay_signature: string;
  status: string;
  paid_at: string;
}
