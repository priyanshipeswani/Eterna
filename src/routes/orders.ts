import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { nanoid } from 'nanoid';
import { prisma } from '../lib/prisma';
import { addOrderToQueue } from '../lib/queue';
import { CreateOrderSchema, CreateOrderRequest } from '../types';

export interface WebSocketConnection {
  id: string;
  socket: any;
  orderId?: string;
}

const activeConnections = new Map<string, WebSocketConnection>();

export const orderRoutes = async (fastify: FastifyInstance) => {
  // WebSocket endpoint for order updates
  fastify.register(async function (fastify) {
    fastify.get('/ws', { websocket: true }, (connection, req) => {
      const connectionId = nanoid();
      const wsConnection: WebSocketConnection = {
        id: connectionId,
        socket: connection.socket,
      };
      
      activeConnections.set(connectionId, wsConnection);
      
      connection.socket.on('message', (message: Buffer) => {
        try {
          const data = JSON.parse(message.toString());
          if (data.type === 'subscribe' && data.orderId) {
            wsConnection.orderId = data.orderId;
            activeConnections.set(connectionId, wsConnection);
          }
        } catch (error) {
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

  // Create and execute order
  fastify.post('/api/orders/execute', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const orderData = CreateOrderSchema.parse(request.body) as CreateOrderRequest;
      
      // Find or create user
      let user = await prisma.user.findUnique({
        where: { walletAddress: orderData.walletAddress }
      });
      
      if (!user) {
        user = await prisma.user.create({
          data: { walletAddress: orderData.walletAddress }
        });
      }
      
      // Create order
      const orderId = nanoid();
      const order = await prisma.order.create({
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
      await prisma.orderEvent.create({
        data: {
          orderId: order.id,
          status: 'PENDING',
          message: 'Order received and queued',
        }
      });
      
      // Add to processing queue
      await addOrderToQueue({
        orderId: order.id,
        userId: user.id,
        orderType: orderData.orderType,
        tokenIn: orderData.tokenIn,
        tokenOut: orderData.tokenOut,
        amountIn: orderData.amountIn,
        slippage: orderData.slippage,
      });
      
      // Send initial status to any connected WebSocket clients
      broadcastOrderUpdate({
        orderId: order.id,
        status: 'pending',
        message: 'Order received and queued for processing',
        timestamp: new Date(),
      });
      
      return reply.status(201).send({
        success: true,
        orderId: order.id,
        status: 'pending',
        websocketUrl: `/ws`,
        message: 'Order created and queued for processing',
      });
      
    } catch (error: any) {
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
  fastify.get('/api/orders/:orderId', async (request: FastifyRequest<{ Params: { orderId: string } }>, reply: FastifyReply) => {
    try {
      const { orderId } = request.params;
      
      const order = await prisma.order.findUnique({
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
      
    } catch (error: any) {
      fastify.log.error('Get order error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });
};

// Broadcast order updates to connected WebSocket clients
export const broadcastOrderUpdate = (update: any) => {
  const message = JSON.stringify({
    type: 'orderUpdate',
    payload: update,
  });
  
  activeConnections.forEach((connection) => {
    if (connection.orderId === update.orderId || !connection.orderId) {
      try {
        connection.socket.send(message);
      } catch (error) {
        console.error('WebSocket send error:', error);
        activeConnections.delete(connection.id);
      }
    }
  });
};