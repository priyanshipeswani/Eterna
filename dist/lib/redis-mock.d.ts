export declare const getRedisClient: () => {
    isOpen: boolean;
    connect: () => Promise<void>;
    on: (event: string, callback: Function) => void;
};
export declare const connectRedis: () => Promise<{
    isOpen: boolean;
    connect: () => Promise<void>;
    on: (event: string, callback: Function) => void;
}>;
//# sourceMappingURL=redis-mock.d.ts.map