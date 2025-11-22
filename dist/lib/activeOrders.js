"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActiveOrderService = void 0;
const redis_1 = require("./redis");
// In-memory fallback when Redis is not available
class MemoryActiveOrderStore {
    static store = new Map();
    static async storeActiveOrder(orderData) {
        this.store.set(orderData.orderId, orderData);
        // Auto-expire after 1 hour
        setTimeout(() => {
            this.store.delete(orderData.orderId);
        }, 3600000);
    }
    static async getActiveOrder(orderId) {
        return this.store.get(orderId) || null;
    }
    static async updateActiveOrderStatus(orderId, status) {
        const order = this.store.get(orderId);
        if (order) {
            order.status = status;
            this.store.set(orderId, order);
        }
    }
    static async removeActiveOrder(orderId) {
        this.store.delete(orderId);
    }
    static async getActiveOrdersByUser(userId) {
        return Array.from(this.store.values()).filter(order => order.userId === userId);
    }
}
class ActiveOrderService {
    static KEY_PREFIX = 'active_order:';
    static EXPIRY_SECONDS = 3600; // 1 hour
    static redisAvailable = null;
    // Check if Redis is available
    static async isRedisAvailable() {
        if (this.redisAvailable !== null) {
            return this.redisAvailable;
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            await client.ping();
            this.redisAvailable = true;
            return true;
        }
        catch (error) {
            console.warn('Redis not available, falling back to memory store:', error instanceof Error ? error.message : String(error));
            this.redisAvailable = false;
            return false;
        }
    }
    // Store active order in Redis or memory
    static async storeActiveOrder(orderData) {
        if (!(await this.isRedisAvailable())) {
            return MemoryActiveOrderStore.storeActiveOrder(orderData);
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            const key = this.KEY_PREFIX + orderData.orderId;
            const serializedData = JSON.stringify({
                ...orderData,
                createdAt: orderData.createdAt.toISOString(),
                updatedAt: new Date().toISOString()
            });
            await client.setEx(key, this.EXPIRY_SECONDS, serializedData);
            // Also add to active orders set for easy listing
            await client.sAdd('active_orders', orderData.orderId);
            console.log(`✅ Stored active order ${orderData.orderId} in Redis`);
        }
        catch (error) {
            console.error(`❌ Failed to store active order ${orderData.orderId}:`, error);
            // Don't throw - Redis storage is not critical for order processing
        }
    }
    // Update order status in Redis or memory
    static async updateActiveOrderStatus(orderId, status, additionalData) {
        if (!(await this.isRedisAvailable())) {
            return MemoryActiveOrderStore.updateActiveOrderStatus(orderId, status);
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            const key = this.KEY_PREFIX + orderId;
            // Get existing order data
            const existingData = await client.get(key);
            if (!existingData) {
                console.warn(`⚠️ Active order ${orderId} not found in Redis for update`);
                return;
            }
            const orderData = JSON.parse(existingData);
            orderData.status = status;
            orderData.updatedAt = new Date().toISOString();
            if (additionalData) {
                Object.assign(orderData, additionalData);
            }
            await client.setEx(key, this.EXPIRY_SECONDS, JSON.stringify(orderData));
            console.log(`✅ Updated active order ${orderId} status to ${status}`);
        }
        catch (error) {
            console.error(`❌ Failed to update active order ${orderId}:`, error);
            // Fallback to memory store
            return MemoryActiveOrderStore.updateActiveOrderStatus(orderId, status);
        }
    }
    // Get active order from Redis or memory
    static async getActiveOrder(orderId) {
        if (!(await this.isRedisAvailable())) {
            return MemoryActiveOrderStore.getActiveOrder(orderId);
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            const key = this.KEY_PREFIX + orderId;
            const data = await client.get(key);
            if (!data)
                return null;
            const orderData = JSON.parse(data);
            return {
                ...orderData,
                createdAt: new Date(orderData.createdAt)
            };
        }
        catch (error) {
            console.error(`❌ Failed to get active order ${orderId}:`, error);
            return null;
        }
    }
    // Remove active order from Redis or memory (when completed/failed)
    static async removeActiveOrder(orderId) {
        if (!(await this.isRedisAvailable())) {
            return MemoryActiveOrderStore.removeActiveOrder(orderId);
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            const key = this.KEY_PREFIX + orderId;
            await client.del(key);
            await client.sRem('active_orders', orderId);
            console.log(`✅ Removed active order ${orderId} from Redis`);
        }
        catch (error) {
            console.error(`❌ Failed to remove active order ${orderId}:`, error);
            // Fallback to memory store
            return MemoryActiveOrderStore.removeActiveOrder(orderId);
        }
    }
    // Get all active order IDs
    static async getAllActiveOrderIds() {
        if (!(await this.isRedisAvailable())) {
            const orders = await MemoryActiveOrderStore.getActiveOrdersByUser('');
            return orders.map(o => o.orderId);
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            return await client.sMembers('active_orders');
        }
        catch (error) {
            console.error('❌ Failed to get active order IDs:', error);
            // Fallback to memory store
            const orders = await MemoryActiveOrderStore.getActiveOrdersByUser('');
            return orders.map(o => o.orderId);
        }
    }
    // Get active orders count
    static async getActiveOrdersCount() {
        if (!(await this.isRedisAvailable())) {
            const orders = await MemoryActiveOrderStore.getActiveOrdersByUser('');
            return orders.length;
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            return await client.sCard('active_orders');
        }
        catch (error) {
            console.error('❌ Failed to get active orders count:', error);
            // Fallback to memory store
            const orders = await MemoryActiveOrderStore.getActiveOrdersByUser('');
            return orders.length;
        }
    }
    // Clean up expired orders (manual cleanup if needed)
    static async cleanupExpiredOrders() {
        if (!(await this.isRedisAvailable())) {
            // Memory store handles expiry automatically, nothing to clean
            return 0;
        }
        try {
            const client = (0, redis_1.getRedisClient)();
            const activeOrderIds = await client.sMembers('active_orders');
            let cleanedCount = 0;
            for (const orderId of activeOrderIds) {
                const key = this.KEY_PREFIX + orderId;
                const exists = await client.exists(key);
                if (!exists) {
                    await client.sRem('active_orders', orderId);
                    cleanedCount++;
                }
            }
            if (cleanedCount > 0) {
                console.log(`✅ Cleaned up ${cleanedCount} expired orders from Redis`);
            }
            return cleanedCount;
        }
        catch (error) {
            console.error('❌ Failed to cleanup expired orders:', error);
            return 0;
        }
    }
}
exports.ActiveOrderService = ActiveOrderService;
//# sourceMappingURL=activeOrders.js.map