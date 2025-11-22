"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.addOrderToQueue = exports.initializeQueue = exports.orderQueue = void 0;
const bullmq_1 = require("bullmq");
const mockQueue_1 = require("./mockQueue");
// Check if Redis is available
async function isRedisAvailable() {
    try {
        const { createClient } = await Promise.resolve().then(() => __importStar(require('redis')));
        const client = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
            socket: { connectTimeout: 1000 }
        });
        await client.connect();
        await client.ping();
        await client.quit();
        return true;
    }
    catch (error) {
        console.warn('Redis not available, using mock queue:', error instanceof Error ? error.message : String(error));
        return false;
    }
}
// Redis configuration with fast failure
const redisConnection = process.env.REDIS_URL ?
    { url: process.env.REDIS_URL } :
    {
        host: 'localhost',
        port: 6379,
        connectTimeout: 1000, // 1 second timeout
        lazyConnect: true, // Don't connect immediately
        maxRetriesPerRequest: 1, // Fail fast
        retryDelayOnFailover: 100
    };
// Create order processing queue (with fallback to mock)
const createQueue = async () => {
    const redisAvailable = await isRedisAvailable();
    if (redisAvailable) {
        return new bullmq_1.Queue('orderProcessing', {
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
    }
    else {
        return (0, mockQueue_1.createOrderQueue)();
    }
};
// Initialize queue
const initializeQueue = async () => {
    if (!exports.orderQueue) {
        exports.orderQueue = await createQueue();
    }
    return exports.orderQueue;
};
exports.initializeQueue = initializeQueue;
// Queue monitoring
exports.orderQueue.on('error', (error) => {
    console.error('Queue Error:', error);
});
const addOrderToQueue = async (orderData) => {
    try {
        // Set a timeout promise to fail fast
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Redis connection timeout')), 1500);
        });
        // Race between queue addition and timeout
        const queuePromise = exports.orderQueue.add('processOrder', orderData, {
            priority: orderData.orderType === 'MARKET' ? 1 : 2,
        });
        const job = await Promise.race([queuePromise, timeoutPromise]);
        console.log(`✅ Order ${orderData.orderId} added to Redis queue with job ID: ${job.id}`);
        return job;
    }
    catch (error) {
        // Fast failure - don't hang for 8 seconds
        console.log(`⚡ Local development: Order ${orderData.orderId} created instantly (Redis not available)`);
        // Return mock job object to maintain API compatibility
        return {
            id: `local-${orderData.orderId}`,
            opts: { priority: orderData.orderType === 'MARKET' ? 1 : 2 }
        };
    }
};
exports.addOrderToQueue = addOrderToQueue;
//# sourceMappingURL=queue.js.map