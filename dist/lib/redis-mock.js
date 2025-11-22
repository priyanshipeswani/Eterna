"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRedis = exports.getRedisClient = void 0;
// Mock Redis client for local testing without Docker
let mockJobs = [];
let jobIdCounter = 1;
const mockRedisClient = {
    isOpen: true,
    connect: async () => { },
    on: (event, callback) => { },
};
const getRedisClient = () => {
    console.log('Using mock Redis client for local testing');
    return mockRedisClient;
};
exports.getRedisClient = getRedisClient;
const connectRedis = async () => {
    console.log('Connected to mock Redis');
    return mockRedisClient;
};
exports.connectRedis = connectRedis;
//# sourceMappingURL=redis-mock.js.map