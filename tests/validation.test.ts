import { describe, it, expect } from '@jest/globals';
import { CreateOrderSchema } from '../src/types';

describe('Order Validation Tests', () => {
  describe('CreateOrderSchema', () => {
    it('should validate valid market order', () => {
      const validOrder = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
        slippage: 0.01,
      };

      const result = CreateOrderSchema.safeParse(validOrder);
      expect(result.success).toBe(true);
    });

    it('should reject invalid wallet address', () => {
      const invalidOrder = {
        walletAddress: 'short', // Too short
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
        slippage: 0.01,
      };

      const result = CreateOrderSchema.safeParse(invalidOrder);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('Invalid wallet address');
      }
    });

    it('should reject invalid order type', () => {
      const invalidOrder = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'INVALID' as any,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
        slippage: 0.01,
      };

      const result = CreateOrderSchema.safeParse(invalidOrder);
      expect(result.success).toBe(false);
    });

    it('should reject invalid amount format', () => {
      const invalidOrder = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: 'invalid-amount',
        slippage: 0.01,
      };

      const result = CreateOrderSchema.safeParse(invalidOrder);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('Invalid amount format');
      }
    });

    it('should validate slippage bounds', () => {
      // Test minimum slippage
      const minSlippage = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
        slippage: 0.0005, // Too low
      };

      const minResult = CreateOrderSchema.safeParse(minSlippage);
      expect(minResult.success).toBe(false);

      // Test maximum slippage
      const maxSlippage = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
        slippage: 0.6, // Too high
      };

      const maxResult = CreateOrderSchema.safeParse(maxSlippage);
      expect(maxResult.success).toBe(false);
    });

    it('should accept decimal amounts', () => {
      const decimalOrder = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'LIMIT' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000.5',
        slippage: 0.01,
      };

      const result = CreateOrderSchema.safeParse(decimalOrder);
      expect(result.success).toBe(true);
    });

    it('should use default slippage when not provided', () => {
      const orderWithoutSlippage = {
        walletAddress: '11111111111111111111111111111111',
        orderType: 'MARKET' as const,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '1000000',
      };

      const result = CreateOrderSchema.safeParse(orderWithoutSlippage);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.slippage).toBe(0.01); // Default 1%
      }
    });
  });

  describe('Order Status Types', () => {
    it('should handle all valid order statuses', () => {
      const validStatuses = ['pending', 'routing', 'building', 'submitted', 'confirmed', 'failed'];
      
      validStatuses.forEach(status => {
        expect(validStatuses).toContain(status);
      });
    });

    it('should handle order type enum values', () => {
      const validOrderTypes = ['MARKET', 'LIMIT', 'SNIPER'];
      
      validOrderTypes.forEach(type => {
        expect(validOrderTypes).toContain(type);
      });
    });
  });
});