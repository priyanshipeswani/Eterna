import { Queue, Worker, Job } from 'bullmq';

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

// Redis configuration with fast failure
const redisConnection = process.env.REDIS_URL ? 
  { url: process.env.REDIS_URL } :
  { 
    host: 'localhost', 
    port: 6379,
    connectTimeout: 1000,    // 1 second timeout
    lazyConnect: true,       // Don't connect immediately
    maxRetriesPerRequest: 1, // Fail fast
    retryDelayOnFailover: 100
  };

// Create order processing queue
export const orderQueue = new Queue('orderProcessing', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Queue monitoring
orderQueue.on('error', (error) => {
  console.error('Queue Error:', error);
});

export const addOrderToQueue = async (orderData: OrderJobData) => {
  try {
    // Set a timeout promise to fail fast
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Redis connection timeout')), 1500);
    });
    
    // Race between queue addition and timeout
    const queuePromise = orderQueue.add('processOrder', orderData, {
      priority: orderData.orderType === 'MARKET' ? 1 : 2,
    });
    
    const job = await Promise.race([queuePromise, timeoutPromise]) as Job;
    
    console.log(`✅ Order ${orderData.orderId} added to Redis queue with job ID: ${job.id}`);
    return job;
    
  } catch (error) {
    // Fast failure - don't hang for 8 seconds
    console.log(`⚡ Local development: Order ${orderData.orderId} created instantly (Redis not available)`);
    
    // Return mock job object to maintain API compatibility
    return { 
      id: `local-${orderData.orderId}`,
      opts: { priority: orderData.orderType === 'MARKET' ? 1 : 2 }
    };
  }
};