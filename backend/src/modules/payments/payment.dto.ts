export interface CreatePaymentOrderDTO {
  amount: number;
}

export interface PaymentOrderResponseDTO {
  id: string;
  amount: number;
  currency: string;
  qr_code_url: string;
  status: string;
  created_at: string;
}

export interface VerifyPaymentDTO {
  orderId: string;
  amount?: number;
}

export interface VerifyPaymentResponseDTO {
  message: string;
  payment_id: string;
  order_id: string;
  status: string;
  amount: number;
  paid_at: string;
}

export interface CompletePaymentResponseDTO {
  message: string;
  payment_id: string;
  order_id: string;
  status: string;
  paid_at: string;
}
