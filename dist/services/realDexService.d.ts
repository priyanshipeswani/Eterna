import { Connection } from '@solana/web3.js';
import { DexQuote, SwapParams, SwapResult } from './dexService';
interface RealDexQuote extends DexQuote {
    poolAddress?: string;
    route?: any[];
    impact?: number;
}
interface RealSwapParams extends SwapParams {
    userPublicKey?: string;
    connection?: Connection;
}
declare class RealDexService {
    private connection;
    private useRealDex;
    constructor();
    getDexQuotes(tokenIn: string, tokenOut: string, amountIn: string): Promise<{
        raydium: RealDexQuote;
        meteora: RealDexQuote;
    }>;
    private getRaydiumQuote;
    private getMeteoraQuote;
    executeSwap(params: RealSwapParams): Promise<SwapResult>;
}
export declare const realDexService: RealDexService;
export declare const getDexQuotes: (tokenIn: string, tokenOut: string, amountIn: string) => Promise<{
    raydium: RealDexQuote;
    meteora: RealDexQuote;
}>;
export declare const executeRealSwap: (params: RealSwapParams) => Promise<SwapResult>;
export { DexQuote, SwapParams, SwapResult, executeMockSwap } from './dexService';
//# sourceMappingURL=realDexService.d.ts.map