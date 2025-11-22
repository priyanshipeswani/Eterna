import { Job } from 'bullmq';
export interface OrderJobData {
    orderId: string;
    userId: string;
    orderType: 'MARKET' | 'LIMIT' | 'SNIPER';
    tokenIn: string;
    tokenOut: string;
    amountIn: string;
    slippage: number;
    websocketId?: string;
}
export declare let orderQueue: any;
export declare const initializeQueue: () => Promise<any>;
export declare const addOrderToQueue: (orderData: OrderJobData) => Promise<Job<any, any, string> | {
    id: string;
    opts: {
        priority: number;
    };
}>;
//# sourceMappingURL=queue.d.ts.map