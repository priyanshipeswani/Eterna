"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stopOrderWorker = exports.startOrderWorker = void 0;
const bullmq_1 = require("bullmq");
const prisma_1 = require("../lib/prisma");
const orders_1 = require("../routes/orders");
const activeOrders_1 = require("../lib/activeOrders");
const queue_1 = require("../lib/queue");
const realDexService_1 = require("../services/realDexService");
const mockQueue_1 = require("../lib/mockQueue");
let worker = null;
const startOrderWorker = () => {
    if (worker) {
        console.log('Worker already running');
        return worker;
    }
    // Check if we're using mock queue or real BullMQ
    const useMock = !process.env.REDIS_URL || process.env.NODE_ENV === 'development';
    if (useMock) {
        // Use mock worker
        worker = (0, mockQueue_1.createOrderWorker)('orderProcessing', processOrderJob, {
            concurrency: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10'),
        });
        // Set up mock job processing
        if (queue_1.orderQueue && queue_1.orderQueue.on) {
            queue_1.orderQueue.on('completed', async (jobData) => {
                console.log(`Mock worker processed job for order ${jobData.data.orderId}`);
                await processOrderJob(jobData);
            });
        }
    }
    else {
        // Use real BullMQ worker
        worker = new bullmq_1.Worker('orderProcessing', processOrderJob, {
            connection: { host: 'localhost', port: 6379 },
            concurrency: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10'),
            limiter: {
                max: parseInt(process.env.MAX_ORDERS_PER_MINUTE || '100'),
                duration: 60 * 1000, // 1 minute
            },
        });
        worker.on('completed', (job) => {
            console.log(`Job ${job.id} completed successfully`);
        });
        worker.on('failed', (job, err) => {
            console.error(`Job ${job?.id} failed:`, err);
        });
        worker.on('error', (err) => {
            console.error('Worker error:', err);
        });
    }
    console.log('Order processing worker started');
    return worker;
};
exports.startOrderWorker = startOrderWorker;
const stopOrderWorker = async () => {
    if (worker) {
        await worker.close();
        worker = null;
        console.log('Order processing worker stopped');
    }
};
exports.stopOrderWorker = stopOrderWorker;
const processOrderJob = async (job) => {
    const { orderId, orderType, tokenIn, tokenOut, amountIn, slippage } = job.data;
    try {
        console.log(`Processing order ${orderId}`);
        // Update order status to ROUTING
        await updateOrderStatus(orderId, 'ROUTING', 'Comparing DEX prices');
        // Get quotes from DEXs
        const quotes = await (0, realDexService_1.getDexQuotes)(tokenIn, tokenOut, amountIn);
        console.log(`Got quotes for order ${orderId}:`, quotes);
        // Choose best DEX
        const bestQuote = quotes.raydium.amountOut > quotes.meteora.amountOut
            ? { dex: 'raydium', quote: quotes.raydium }
            : { dex: 'meteora', quote: quotes.meteora };
        console.log(`Best DEX for order ${orderId}: ${bestQuote.dex}`);
        // Update order status to BUILDING
        await updateOrderStatus(orderId, 'BUILDING', `Building transaction on ${bestQuote.dex}`, {
            selectedDEX: bestQuote.dex,
            bestPrice: bestQuote.quote.price,
        });
        // Simulate transaction building delay
        await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
        // Update order status to SUBMITTED
        await updateOrderStatus(orderId, 'SUBMITTED', 'Transaction submitted to blockchain');
        // Execute swap (real or mock based on environment)
        const swapResult = await (0, realDexService_1.executeRealSwap)({
            dex: bestQuote.dex,
            tokenIn,
            tokenOut,
            amountIn,
            expectedAmountOut: bestQuote.quote.amountOut,
            slippage,
        });
        // Update order status to CONFIRMED
        await updateOrderStatus(orderId, 'CONFIRMED', 'Transaction confirmed', {
            selectedDEX: bestQuote.dex,
            finalPrice: swapResult.finalPrice,
            txHash: swapResult.txHash,
        });
        // Update order in database
        await prisma_1.prisma.order.update({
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
        // Remove from active orders in Redis (order completed)
        await activeOrders_1.ActiveOrderService.removeActiveOrder(orderId);
        console.log(`Order ${orderId} completed successfully`);
    }
    catch (error) {
        console.error(`Order ${orderId} processing failed:`, error);
        // Update order status to FAILED
        await updateOrderStatus(orderId, 'FAILED', 'Order processing failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        // Update order in database
        await prisma_1.prisma.order.update({
            where: { id: orderId },
            data: {
                status: 'FAILED',
            },
        });
        // Remove from active orders in Redis (order failed)
        await activeOrders_1.ActiveOrderService.removeActiveOrder(orderId);
        throw error; // Re-throw for BullMQ retry logic
    }
};
const updateOrderStatus = async (orderId, status, message, data) => {
    // Create order event in database
    await prisma_1.prisma.orderEvent.create({
        data: {
            orderId,
            status,
            message,
            data: data || null,
        },
    });
    // Update active order status in Redis
    await activeOrders_1.ActiveOrderService.updateActiveOrderStatus(orderId, status, data);
    // Broadcast update via WebSocket
    (0, orders_1.broadcastOrderUpdate)({
        orderId,
        status: status.toLowerCase(),
        message,
        data,
        timestamp: new Date(),
    });
};
//# sourceMappingURL=orderWorker.js.map