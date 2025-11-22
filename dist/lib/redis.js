"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRedis = exports.getRedisClient = void 0;
const redis_1 = __importDefault(require("redis"));
let redisClient = null;
const getRedisClient = () => {
    if (!redisClient) {
        redisClient = redis_1.default.createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
        });
        redisClient.on('error', (err) => console.error('Redis Client Error', err));
    }
    return redisClient;
};
exports.getRedisClient = getRedisClient;
const connectRedis = async () => {
    const client = (0, exports.getRedisClient)();
    if (!client.isOpen) {
        await client.connect();
    }
    return client;
};
exports.connectRedis = connectRedis;
//# sourceMappingURL=redis.js.map