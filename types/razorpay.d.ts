declare module "razorpay" {
  export interface RazorpayOptions {
    key_id: string;
    key_secret: string;
  }

  export interface RazorpayOrder {
    id: string;
    amount: number;
    currency: string;
    status?: string;
  }

  export interface RazorpayPayment {
    id: string;
    amount: number;
    currency: string;
    order_id: string;
    status: string;
  }

  export interface RazorpayOrders {
    fetch(orderId: string): Promise<RazorpayOrder>;
  }

  export interface RazorpayPayments {
    fetch(paymentId: string): Promise<RazorpayPayment>;
  }

  export default class Razorpay {
    constructor(options: RazorpayOptions);
    orders: RazorpayOrders;
    payments: RazorpayPayments;
  }
}
