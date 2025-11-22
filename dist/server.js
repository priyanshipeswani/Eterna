"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const websocket_1 = __importDefault(require("@fastify/websocket"));
const cors_1 = __importDefault(require("@fastify/cors"));
const orders_1 = require("./routes/orders");
const queue_1 = require("./lib/queue");
const orderWorker_1 = require("./workers/orderWorker");
const fastify = (0, fastify_1.default)({
    logger: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
});
// Register plugins
fastify.register(cors_1.default, {
    origin: true,
    credentials: true,
});
fastify.register(websocket_1.default);
// Health check endpoint
fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date() };
});
// Register routes
fastify.register(orders_1.orderRoutes);
// Graceful shutdown
const gracefulShutdown = async (signal) => {
    fastify.log.info(`Received ${signal}, shutting down gracefully`);
    try {
        await fastify.close();
        process.exit(0);
    }
    catch (error) {
        fastify.log.error('Error during shutdown:', error);
        process.exit(1);
    }
};
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
// Start server
const start = async () => {
    try {
        // Initialize queue (mock or real)
        await (0, queue_1.initializeQueue)();
        fastify.log.info('Queue initialized');
        // Start order processing worker
        (0, orderWorker_1.startOrderWorker)();
        fastify.log.info('Order worker started');
        // Start server
        const port = parseInt(process.env.PORT || '3000');
        const host = process.env.HOST || 'localhost';
        await fastify.listen({ port, host });
        fastify.log.info(`Server listening on http://${host}:${port}`);
    }
    catch (error) {
        fastify.log.error('Server startup error:', error);
        process.exit(1);
    }
};
// Handle unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
    fastify.log.error('Unhandled Rejection at promise, reason:', reason);
    process.exit(1);
});
start();
//# sourceMappingURL=server.js.map