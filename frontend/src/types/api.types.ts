export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface PaymentOrderResponse {
  id: string;
  amount: number;
  currency: string;
  qr_code_url: string;
  status: string;
  created_at: string;
}

export interface PaymentVerifyResponse {
  message: string;
  payment_id: string;
  order_id: string;
  status: string;
  amount: number;
  paid_at: string;
}
