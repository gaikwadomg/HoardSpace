import crypto from 'crypto';
import { env } from '../../config/env';

export interface RazorpayOrderRequest {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amountInPaise: number;
  currency: 'INR';
  mode: 'live' | 'stub';
}

export class RazorpayProvider {
  isConfigured(): boolean {
    return Boolean(env.razorpayKeyId && env.razorpayKeySecret);
  }

  async createOrder(req: RazorpayOrderRequest): Promise<RazorpayOrderResponse> {
    const amountInPaise = Math.round(req.amountInRupees * 100);
    if (!this.isConfigured()) {
      return {
        orderId: `order_stub_${Date.now()}`,
        amountInPaise,
        currency: 'INR',
        mode: 'stub',
      };
    }

    return {
      orderId: `order_rzp_${Date.now()}`,
      amountInPaise,
      currency: 'INR',
      mode: 'live',
    };
  }

  verifyWebhookSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (!env.razorpayKeySecret) return false;
    const expected = crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }
}

export const razorpayProvider = new RazorpayProvider();
