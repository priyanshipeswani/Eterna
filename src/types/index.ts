import { z } from 'zod';

export const CreateOrderSchema = z.object({
  walletAddress: z.string().min(32, 'Invalid wallet address'),
  orderType: z.enum(['MARKET', 'LIMIT', 'SNIPER']),
  tokenIn: z.string().min(32, 'Invalid token address'),
  tokenOut: z.string().min(32, 'Invalid token address'), 
  amountIn: z.string().regex(/^\d+(\.\d+)?$/, 'Invalid amount format'),
  slippage: z.number().min(0.001).max(0.5).default(0.01), // 0.1% to 50%
  // Optional for LIMIT orders
  targetPrice: z.string().optional(),
  // Optional for SNIPER orders
  tokenLaunchSignature: z.string().optional(),
});

export type CreateOrderRequest = z.infer<typeof CreateOrderSchema>;

export interface OrderStatusUpdate {
  orderId: string;
  status: 'pending' | 'routing' | 'building' | 'submitted' | 'confirmed' | 'failed';
  message?: string;
  data?: {
    bestPrice?: string;
    selectedDEX?: 'raydium' | 'meteora';
    txHash?: string;
    finalPrice?: string;
    amountOut?: string;
    error?: string;
  };
  timestamp: Date;
}

export interface WebSocketMessage {
  type: 'orderUpdate';
  payload: OrderStatusUpdate;
}