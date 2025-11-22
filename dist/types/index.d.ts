import { z } from 'zod';
export declare const CreateOrderSchema: z.ZodObject<{
    walletAddress: z.ZodString;
    orderType: z.ZodEnum<["MARKET", "LIMIT", "SNIPER"]>;
    tokenIn: z.ZodString;
    tokenOut: z.ZodString;
    amountIn: z.ZodString;
    slippage: z.ZodDefault<z.ZodNumber>;
    targetPrice: z.ZodOptional<z.ZodString>;
    tokenLaunchSignature: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    walletAddress: string;
    orderType: "MARKET" | "LIMIT" | "SNIPER";
    tokenIn: string;
    tokenOut: string;
    amountIn: string;
    slippage: number;
    targetPrice?: string | undefined;
    tokenLaunchSignature?: string | undefined;
}, {
    walletAddress: string;
    orderType: "MARKET" | "LIMIT" | "SNIPER";
    tokenIn: string;
    tokenOut: string;
    amountIn: string;
    slippage?: number | undefined;
    targetPrice?: string | undefined;
    tokenLaunchSignature?: string | undefined;
}>;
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
//# sourceMappingURL=index.d.ts.map