export interface ActiveOrder {
    orderId: string;
    userId: string;
    status: string;
    orderType: string;
    tokenIn: string;
    tokenOut: string;
    amountIn: string;
    createdAt: Date;
    websocketConnectionId?: string;
}
export declare class ActiveOrderService {
    private static readonly KEY_PREFIX;
    private static readonly EXPIRY_SECONDS;
    private static redisAvailable;
    private static isRedisAvailable;
    static storeActiveOrder(orderData: ActiveOrder): Promise<void>;
    static updateActiveOrderStatus(orderId: string, status: string, additionalData?: any): Promise<void>;
    static getActiveOrder(orderId: string): Promise<ActiveOrder | null>;
    static removeActiveOrder(orderId: string): Promise<void>;
    static getAllActiveOrderIds(): Promise<string[]>;
    static getActiveOrdersCount(): Promise<number>;
    static cleanupExpiredOrders(): Promise<number>;
}
//# sourceMappingURL=activeOrders.d.ts.map