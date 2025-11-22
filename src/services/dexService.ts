import { nanoid } from 'nanoid';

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

// Mock DEX price fetching with realistic delays and variance
export const getDexQuotes = async (
  tokenIn: string,
  tokenOut: string, 
  amountIn: string
): Promise<{ raydium: DexQuote; meteora: DexQuote }> => {
  const basePrice = 0.00001 + Math.random() * 0.001; // Random base price
  const amountInNum = parseFloat(amountIn);
  
  // Simulate parallel API calls with different delays
  const [raydiumQuote, meteoraQuote] = await Promise.all([
    simulateRaydiumQuote(basePrice, amountInNum),
    simulateMeteoraQuote(basePrice, amountInNum),
  ]);
  
  return {
    raydium: raydiumQuote,
    meteora: meteoraQuote,
  };
};

const simulateRaydiumQuote = async (basePrice: number, amountIn: number): Promise<DexQuote> => {
  // Random delay between 200ms - 3s
  const delay = 200 + Math.random() * 2800;
  const startTime = Date.now();
  
  await new Promise(resolve => setTimeout(resolve, delay));
  
  // Price variance of 2-5%
  const priceVariance = 0.02 + Math.random() * 0.03;
  const price = basePrice * (1 + (Math.random() > 0.5 ? priceVariance : -priceVariance));
  const amountOut = (amountIn * price).toString();
  
  return {
    dex: 'raydium',
    price: price.toFixed(8),
    amountOut: amountOut,
    fee: '0.25', // 0.25% fee
    priceImpact: (Math.random() * 2).toFixed(2), // 0-2% price impact
    responseTime: Date.now() - startTime,
  };
};

const simulateMeteoraQuote = async (basePrice: number, amountIn: number): Promise<DexQuote> => {
  // Random delay between 200ms - 3s  
  const delay = 200 + Math.random() * 2800;
  const startTime = Date.now();
  
  await new Promise(resolve => setTimeout(resolve, delay));
  
  // Price variance of 2-5%
  const priceVariance = 0.02 + Math.random() * 0.03;
  const price = basePrice * (1 + (Math.random() > 0.5 ? priceVariance : -priceVariance));
  const amountOut = (amountIn * price).toString();
  
  return {
    dex: 'meteora',
    price: price.toFixed(8),
    amountOut: amountOut,
    fee: '0.30', // 0.30% fee
    priceImpact: (Math.random() * 2).toFixed(2), // 0-2% price impact
    responseTime: Date.now() - startTime,
  };
};

// Mock swap execution
export const executeMockSwap = async (params: SwapParams): Promise<SwapResult> => {
  // Simulate transaction execution delay
  const executionDelay = 1000 + Math.random() * 3000; // 1-4 seconds
  await new Promise(resolve => setTimeout(resolve, executionDelay));
  
  // Apply slippage (random between 0% and max slippage)
  const actualSlippage = Math.random() * params.slippage;
  const slippageMultiplier = 1 - actualSlippage;
  const finalAmountOut = (parseFloat(params.expectedAmountOut) * slippageMultiplier).toString();
  
  // Calculate final price
  const finalPrice = (parseFloat(finalAmountOut) / parseFloat(params.amountIn)).toString();
  
  // Generate mock transaction hash
  const txHash = `0x${nanoid(32).toLowerCase()}${nanoid(32).toLowerCase()}`;
  
  return {
    txHash,
    finalPrice,
    amountOut: finalAmountOut,
    actualSlippage: (actualSlippage * 100).toFixed(3), // Convert to percentage
    gasFee: (0.001 + Math.random() * 0.01).toFixed(6), // 0.001-0.011 SOL
  };
};