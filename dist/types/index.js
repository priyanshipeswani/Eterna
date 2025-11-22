"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateOrderSchema = void 0;
const zod_1 = require("zod");
exports.CreateOrderSchema = zod_1.z.object({
    walletAddress: zod_1.z.string().min(32, 'Invalid wallet address'),
    orderType: zod_1.z.enum(['MARKET', 'LIMIT', 'SNIPER']),
    tokenIn: zod_1.z.string().min(32, 'Invalid token address'),
    tokenOut: zod_1.z.string().min(32, 'Invalid token address'),
    amountIn: zod_1.z.string().regex(/^\d+(\.\d+)?$/, 'Invalid amount format'),
    slippage: zod_1.z.number().min(0.001).max(0.5).default(0.01), // 0.1% to 50%
    // Optional for LIMIT orders
    targetPrice: zod_1.z.string().optional(),
    // Optional for SNIPER orders
    tokenLaunchSignature: zod_1.z.string().optional(),
});
//# sourceMappingURL=index.js.map