import Fastify from 'fastify';
import websocketPlugin from '@fastify/websocket';
import cors from '@fastify/cors';
import { orderRoutes } from './routes/orders';
// Mock Redis for local testing
const connectRedis = async () => {
  console.log('Connected to mock Redis for local testing');
  return Promise.resolve();
};
import { startOrderWorker } from './workers/orderWorker';

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// Register plugins
fastify.register(cors, {
  origin: true,
  credentials: true,
});

fastify.register(websocketPlugin);

// Health check endpoint
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date() };
});

// Register routes
fastify.register(orderRoutes);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  fastify.log.info(`Received ${signal}, shutting down gracefully`);
  
  try {
    await fastify.close();
    process.exit(0);
  } catch (error: any) {
    fastify.log.error('Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const start = async () => {
  try {
    // Connect to Redis
    await connectRedis();
    fastify.log.info('Connected to Redis');
    
    // Start order processing worker
    startOrderWorker();
    fastify.log.info('Order worker started');
    
    // Start server
    const port = parseInt(process.env.PORT || '3000');
    const host = process.env.HOST || 'localhost';
    
    await fastify.listen({ port, host });
    fastify.log.info(`Server listening on http://${host}:${port}`);
    
  } catch (error: any) {
    fastify.log.error('Server startup error:', error);
    process.exit(1);
  }
};

// Handle unhandled rejections
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  fastify.log.error('Unhandled Rejection at promise, reason:', reason);
  process.exit(1);
});

start();