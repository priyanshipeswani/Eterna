"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.broadcastOrderUpdate = exports.orderRoutes = void 0;
// Use crypto.randomUUID for unique IDs instead of nanoid
const crypto_1 = require("crypto");
const prisma_1 = require("../lib/prisma");
const queue_1 = require("../lib/queue");
const activeOrders_1 = require("../lib/activeOrders");
const types_1 = require("../types");
const activeConnections = new Map();
const orderRoutes = async (fastify) => {
    // WebSocket endpoint for order updates
    fastify.register(async function (fastify) {
        fastify.get('/ws', { websocket: true }, (connection, req) => {
            const connectionId = (0, crypto_1.randomUUID)();
            const wsConnection = {
                id: connectionId,
                socket: connection.socket,
            };
            activeConnections.set(connectionId, wsConnection);
            connection.socket.on('message', (message) => {
                try {
                    const data = JSON.parse(message.toString());
                    if (data.type === 'subscribe' && data.orderId) {
                        wsConnection.orderId = data.orderId;
                        activeConnections.set(connectionId, wsConnection);
                    }
                }
                catch (error) {
                    console.error('WebSocket message error:', error);
                }
            });
            connection.socket.on('close', () => {
                activeConnections.delete(connectionId);
            });
            // Send connection confirmation
            connection.socket.send(JSON.stringify({
                type: 'connected',
                connectionId,
                timestamp: new Date(),
            }));
        });
    });
    // Create and execute order with WebSocket upgrade support
    fastify.post('/api/orders/execute', async (request, reply) => {
        try {
            // Check for WebSocket upgrade request
            const upgradeHeader = request.headers.upgrade;
            const connectionHeader = request.headers.connection;
            const isWebSocketUpgrade = upgradeHeader === 'websocket' &&
                connectionHeader?.toLowerCase().includes('upgrade');
            const orderData = types_1.CreateOrderSchema.parse(request.body);
            // Find or create user
            let user = await prisma_1.prisma.user.findUnique({
                where: { walletAddress: orderData.walletAddress }
            });
            if (!user) {
                user = await prisma_1.prisma.user.create({
                    data: { walletAddress: orderData.walletAddress }
                });
            }
            // Create order
            const orderId = (0, crypto_1.randomUUID)();
            const order = await prisma_1.prisma.order.create({
                data: {
                    id: orderId,
                    userId: user.id,
                    orderType: orderData.orderType,
                    tokenIn: orderData.tokenIn,
                    tokenOut: orderData.tokenOut,
                    amountIn: orderData.amountIn,
                    slippage: orderData.slippage,
                    status: 'PENDING',
                }
            });
            // Create initial event
            await prisma_1.prisma.orderEvent.create({
                data: {
                    orderId: order.id,
                    status: 'PENDING',
                    message: 'Order received and queued',
                }
            });
            // Store active order in Redis
            await activeOrders_1.ActiveOrderService.storeActiveOrder({
                orderId: order.id,
                userId: user.id,
                status: 'PENDING',
                orderType: orderData.orderType,
                tokenIn: orderData.tokenIn,
                tokenOut: orderData.tokenOut,
                amountIn: orderData.amountIn,
                createdAt: new Date(),
            });
            // Add to processing queue
            await (0, queue_1.addOrderToQueue)({
                orderId: order.id,
                userId: user.id,
                orderType: orderData.orderType,
                tokenIn: orderData.tokenIn,
                tokenOut: orderData.tokenOut,
                amountIn: orderData.amountIn,
                slippage: orderData.slippage,
            });
            // Send initial status to any connected WebSocket clients
            (0, exports.broadcastOrderUpdate)({
                orderId: order.id,
                status: 'pending',
                message: 'Order received and queued for processing',
                timestamp: new Date(),
            });
            // Handle WebSocket upgrade if requested
            if (isWebSocketUpgrade) {
                // Upgrade the connection to WebSocket
                await upgradeToWebSocket(request, reply, order.id);
                return; // Connection is now upgraded, don't send JSON response
            }
            return reply.status(201).send({
                success: true,
                orderId: order.id,
                status: 'pending',
                websocketUrl: `/ws`,
                message: 'Order created and queued for processing',
            });
        }
        catch (error) {
            fastify.log.error('Order creation error:', error);
            if (error?.name === 'ZodError') {
                return reply.status(400).send({
                    success: false,
                    error: 'Validation failed',
                    details: error.errors,
                });
            }
            return reply.status(500).send({
                success: false,
                error: 'Internal server error',
            });
        }
    });
    // Get order status
    fastify.get('/api/orders/:orderId', async (request, reply) => {
        try {
            const { orderId } = request.params;
            const order = await prisma_1.prisma.order.findUnique({
                where: { id: orderId },
                include: {
                    events: {
                        orderBy: { createdAt: 'desc' },
                        take: 10,
                    },
                    user: {
                        select: { walletAddress: true },
                    },
                },
            });
            if (!order) {
                return reply.status(404).send({
                    success: false,
                    error: 'Order not found',
                });
            }
            return reply.send({
                success: true,
                order,
            });
        }
        catch (error) {
            fastify.log.error('Get order error:', error);
            return reply.status(500).send({
                success: false,
                error: 'Internal server error',
            });
        }
    });
};
exports.orderRoutes = orderRoutes;
// Upgrade HTTP connection to WebSocket for order tracking
const upgradeToWebSocket = async (request, reply, orderId) => {
    try {
        const { socket } = request.raw;
        const connectionId = (0, crypto_1.randomUUID)();
        // Perform WebSocket handshake
        const key = request.headers['sec-websocket-key'];
        const acceptKey = require('crypto')
            .createHash('sha1')
            .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
            .digest('base64');
        // Send WebSocket handshake response
        socket.write('HTTP/1.1 101 Switching Protocols\r\n' +
            'Upgrade: websocket\r\n' +
            'Connection: Upgrade\r\n' +
            `Sec-WebSocket-Accept: ${acceptKey}\r\n` +
            '\r\n');
        // Create WebSocket connection wrapper
        const wsConnection = {
            id: connectionId,
            socket: {
                send: (data) => {
                    const frame = createWebSocketFrame(data);
                    socket.write(frame);
                },
                close: () => socket.destroy()
            },
            orderId
        };
        activeConnections.set(connectionId, wsConnection);
        // Send initial connection message
        wsConnection.socket.send(JSON.stringify({
            type: 'connected',
            orderId,
            connectionId,
            timestamp: new Date(),
        }));
        // Handle socket close
        socket.on('close', () => {
            activeConnections.delete(connectionId);
        });
        socket.on('error', (error) => {
            console.error('WebSocket error:', error);
            activeConnections.delete(connectionId);
        });
    }
    catch (error) {
        console.error('WebSocket upgrade error:', error);
        reply.code(400).send({ error: 'WebSocket upgrade failed' });
    }
};
// Create WebSocket frame for sending data
const createWebSocketFrame = (data) => {
    const payload = Buffer.from(data, 'utf8');
    const payloadLength = payload.length;
    let frame;
    if (payloadLength < 126) {
        frame = Buffer.allocUnsafe(2 + payloadLength);
        frame[0] = 0x81; // FIN + text frame
        frame[1] = payloadLength;
        payload.copy(frame, 2);
    }
    else if (payloadLength < 65536) {
        frame = Buffer.allocUnsafe(4 + payloadLength);
        frame[0] = 0x81; // FIN + text frame
        frame[1] = 126;
        frame.writeUInt16BE(payloadLength, 2);
        payload.copy(frame, 4);
    }
    else {
        frame = Buffer.allocUnsafe(10 + payloadLength);
        frame[0] = 0x81; // FIN + text frame
        frame[1] = 127;
        frame.writeUInt32BE(0, 2);
        frame.writeUInt32BE(payloadLength, 6);
        payload.copy(frame, 10);
    }
    return frame;
};
// Broadcast order updates to connected WebSocket clients
const broadcastOrderUpdate = (update) => {
    const message = JSON.stringify({
        type: 'orderUpdate',
        payload: update,
    });
    activeConnections.forEach((connection) => {
        if (connection.orderId === update.orderId || !connection.orderId) {
            try {
                connection.socket.send(message);
            }
            catch (error) {
                console.error('WebSocket send error:', error);
                activeConnections.delete(connection.id);
            }
        }
    });
};
exports.broadcastOrderUpdate = broadcastOrderUpdate;
//# sourceMappingURL=orders.js.map