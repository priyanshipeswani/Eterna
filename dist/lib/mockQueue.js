"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrderWorker = exports.createOrderQueue = void 0;
// Mock queue service for local development without Redis
const events_1 = require("events");
// In-memory job queue
class MockQueue extends events_1.EventEmitter {
    jobs = [];
    processing = false;
    async add(name, data) {
        const job = {
            id: Math.random().toString(36).substring(7),
            data,
            timestamp: Date.now()
        };
        this.jobs.push(job);
        console.log(`📦 Mock Queue: Added job ${job.id} for order ${data.orderId}`);
        // Process jobs immediately (mock concurrency)
        this.processJobs();
        return job;
    }
    async processJobs() {
        if (this.processing || this.jobs.length === 0)
            return;
        this.processing = true;
        while (this.jobs.length > 0) {
            const job = this.jobs.shift();
            console.log(`⚡ Mock Queue: Processing job ${job.id}`);
            try {
                // Simulate async processing
                await new Promise(resolve => setTimeout(resolve, 100));
                // Emit job completion (mock the worker behavior)
                this.emit('completed', { id: job.id, data: job.data });
                console.log(`✅ Mock Queue: Completed job ${job.id}`);
            }
            catch (error) {
                console.error(`❌ Mock Queue: Failed job ${job.id}:`, error);
                this.emit('failed', { id: job.id, data: job.data, error });
            }
        }
        this.processing = false;
    }
    async close() {
        this.jobs = [];
        this.processing = false;
        console.log('🔴 Mock Queue: Closed');
    }
    // Mock worker methods
    on(event, callback) {
        return super.on(event, callback);
    }
}
// Mock worker
class MockWorker extends events_1.EventEmitter {
    constructor(queueName, processor, options) {
        super();
        console.log(`👷 Mock Worker: Started for queue "${queueName}"`);
        // Mock the processor registration
        this.processor = processor;
    }
    processor;
    async close() {
        console.log('🔴 Mock Worker: Closed');
    }
}
// Export mock or real implementations based on environment
const createOrderQueue = () => {
    const useMock = !process.env.REDIS_URL || process.env.NODE_ENV === 'development';
    if (useMock) {
        console.log('🎭 Using Mock Queue (No Redis Required)');
        return new MockQueue();
    }
    // Real BullMQ implementation would go here
    throw new Error('Redis connection required for production queue');
};
exports.createOrderQueue = createOrderQueue;
const createOrderWorker = (queueName, processor, options) => {
    const useMock = !process.env.REDIS_URL || process.env.NODE_ENV === 'development';
    if (useMock) {
        console.log('🎭 Using Mock Worker (No Redis Required)');
        return new MockWorker(queueName, processor, options);
    }
    // Real BullMQ Worker would go here
    throw new Error('Redis connection required for production worker');
};
exports.createOrderWorker = createOrderWorker;
//# sourceMappingURL=mockQueue.js.map