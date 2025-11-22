// Mock Redis client for local testing without Docker
let mockJobs: any[] = [];
let jobIdCounter = 1;

const mockRedisClient = {
  isOpen: true,
  connect: async () => {},
  on: (event: string, callback: Function) => {},
};

export const getRedisClient = () => {
  console.log('Using mock Redis client for local testing');
  return mockRedisClient;
};

export const connectRedis = async () => {
  console.log('Connected to mock Redis');
  return mockRedisClient;
};