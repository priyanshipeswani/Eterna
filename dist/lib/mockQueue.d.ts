import { EventEmitter } from 'events';
import { OrderJobData } from './queue';
declare class MockQueue extends EventEmitter {
    private jobs;
    private processing;
    add(name: string, data: OrderJobData): Promise<{
        id: string;
        data: OrderJobData;
        timestamp: number;
    }>;
    private processJobs;
    close(): Promise<void>;
    on(event: string, callback: (...args: any[]) => void): this;
}
declare class MockWorker extends EventEmitter {
    constructor(queueName: string, processor: Function, options?: any);
    private processor;
    close(): Promise<void>;
}
export declare const createOrderQueue: () => MockQueue;
export declare const createOrderWorker: (queueName: string, processor: Function, options?: any) => MockWorker;
export {};
//# sourceMappingURL=mockQueue.d.ts.map