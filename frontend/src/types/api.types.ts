export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface PaymentOrderResponse {
  id: string;
  amount: number;
  amount_paise: number;
  currency: string;
  key_id: string;
  status: string;
  created_at: string;
}

export interface PaymentVerifyResponse {
  message: string;
  verified: boolean;
  payment_id: string;
  order_id: string;
  razorpay_signature: string;
  status: string;
  paid_at: string;
}
