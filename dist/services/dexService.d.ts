export interface DexQuote {
    dex: 'raydium' | 'meteora';
    price: string;
    amountOut: string;
    fee: string;
    priceImpact: string;
    responseTime: number;
}
export interface SwapParams {
    dex: string;
    tokenIn: string;
    tokenOut: string;
    amountIn: string;
    expectedAmountOut: string;
    slippage: number;
}
export interface SwapResult {
    txHash: string;
    finalPrice: string;
    amountOut: string;
    actualSlippage: string;
    gasFee: string;
}
export declare const getDexQuotes: (tokenIn: string, tokenOut: string, amountIn: string) => Promise<{
    raydium: DexQuote;
    meteora: DexQuote;
}>;
export declare const executeMockSwap: (params: SwapParams) => Promise<SwapResult>;
//# sourceMappingURL=dexService.d.ts.map