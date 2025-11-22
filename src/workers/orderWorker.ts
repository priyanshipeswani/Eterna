import { Worker, Job } from 'bullmq';
import { prisma } from '../lib/prisma';
import { getRedisClient } from '../lib/redis';
import { broadcastOrderUpdate } from '../routes/orders';
import { OrderJobData } from '../lib/queue';
import { getDexQuotes, executeMockSwap } from '../services/dexService';

let worker: Worker | null = null;

export const startOrderWorker = () => {
  if (worker) {
    console.log('Worker already running');
    return worker;
  }

  worker = new Worker('orderProcessing', processOrderJob, {
    connection: { host: 'localhost', port: 6379 },
    concurrency: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10'),
    limiter: {
      max: parseInt(process.env.MAX_ORDERS_PER_MINUTE || '100'),
      duration: 60 * 1000, // 1 minute
    },
  });

  worker.on('completed', (job: Job) => {
    console.log(`Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`Job ${job?.id} failed:`, err);
  });

  worker.on('error', (err: Error) => {
    console.error('Worker error:', err);
  });

  console.log('Order processing worker started');
  return worker;
};

export const stopOrderWorker = async () => {
  if (worker) {
    await worker.close();
    worker = null;
    console.log('Order processing worker stopped');
  }
};

const processOrderJob = async (job: Job<OrderJobData>) => {
  const { orderId, orderType, tokenIn, tokenOut, amountIn, slippage } = job.data;
  
  try {
    console.log(`Processing order ${orderId}`);
    
    // Update order status to ROUTING
    await updateOrderStatus(orderId, 'ROUTING', 'Comparing DEX prices');
    
    // Get quotes from DEXs
    const quotes = await getDexQuotes(tokenIn, tokenOut, amountIn);
    console.log(`Got quotes for order ${orderId}:`, quotes);
    
    // Choose best DEX
    const bestQuote = quotes.raydium.amountOut > quotes.meteora.amountOut 
      ? { dex: 'raydium', quote: quotes.raydium }
      : { dex: 'meteora', quote: quotes.meteora };
    
    console.log(`Best DEX for order ${orderId}: ${bestQuote.dex}`);
    
    // Update order status to BUILDING
    await updateOrderStatus(orderId, 'BUILDING', `Building transaction on ${bestQuote.dex}`, {
      selectedDEX: bestQuote.dex as 'raydium' | 'meteora',
      bestPrice: bestQuote.quote.price,
    });
    
    // Simulate transaction building delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    
    // Update order status to SUBMITTED
    await updateOrderStatus(orderId, 'SUBMITTED', 'Transaction submitted to blockchain');
    
    // Execute swap (mock implementation)
    const swapResult = await executeMockSwap({
      dex: bestQuote.dex,
      tokenIn,
      tokenOut,
      amountIn,
      expectedAmountOut: bestQuote.quote.amountOut,
      slippage,
    });
    
    // Update order status to CONFIRMED
    await updateOrderStatus(orderId, 'CONFIRMED', 'Transaction confirmed', {
      selectedDEX: bestQuote.dex as 'raydium' | 'meteora',
      finalPrice: swapResult.finalPrice,
      txHash: swapResult.txHash,
    });
    
    // Update order in database
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'CONFIRMED',
        selectedDex: bestQuote.dex,
        finalPrice: swapResult.finalPrice,
        amountOut: swapResult.amountOut,
        txHash: swapResult.txHash,
        executedAt: new Date(),
      },
    });
    
    console.log(`Order ${orderId} completed successfully`);
    
  } catch (error) {
    console.error(`Order ${orderId} processing failed:`, error);
    
    // Update order status to FAILED
    await updateOrderStatus(orderId, 'FAILED', 'Order processing failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    
    // Update order in database
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'FAILED',
      },
    });
    
    throw error; // Re-throw for BullMQ retry logic
  }
};

const updateOrderStatus = async (
  orderId: string, 
  status: 'ROUTING' | 'BUILDING' | 'SUBMITTED' | 'CONFIRMED' | 'FAILED',
  message: string,
  data?: any
) => {
  // Create order event in database
  await prisma.orderEvent.create({
    data: {
      orderId,
      status,
      message,
      data: data || null,
    },
  });
  
  // Broadcast update via WebSocket
  broadcastOrderUpdate({
    orderId,
    status: status.toLowerCase(),
    message,
    data,
    timestamp: new Date(),
  });
};