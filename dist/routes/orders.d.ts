import { FastifyInstance } from 'fastify';
export interface WebSocketConnection {
    id: string;
    socket: any;
    orderId?: string;
}
export declare const orderRoutes: (fastify: FastifyInstance) => Promise<void>;
export declare const broadcastOrderUpdate: (update: any) => void;
//# sourceMappingURL=orders.d.ts.map