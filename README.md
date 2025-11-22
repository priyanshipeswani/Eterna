# Crypto Order Execution Engine

A mini DEX aggregator that finds the best prices across Raydium and Meteora, executes trades, and provides real-time WebSocket updates.

## 🏗️ Architecture

- **Fastify Server** with WebSocket support
- **PostgreSQL** for order history persistence  
- **Redis + BullMQ** for job queue processing
- **Mock DEX Integration** (Raydium & Meteora)
- **Real-time Updates** via WebSocket

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose (for databases)
- Git

### Installation

1. **Clone and setup**
```bash
git clone <repository>
cd crypto-order-engine
npm install
```

2. **Environment setup**
```bash
cp .env.example .env
# Edit .env file with your configuration
```

3. **Start databases**
```bash
# Option 1: Docker Compose (recommended)
docker compose up -d

# Option 2: Use cloud databases
# Update DATABASE_URL and REDIS_URL in .env
```

4. **Database setup**
```bash
npx prisma migrate dev
npx prisma generate
```

5. **Start development server**
```bash
npm run dev
```

Server will be available at: `http://localhost:3000`

## 📡 API Endpoints

### Create Order
```bash
POST /api/orders/execute
Content-Type: application/json

{
  "walletAddress": "11111111111111111111111111111111",
  "orderType": "MARKET",
  "tokenIn": "So11111111111111111111111111111111111111112", 
  "tokenOut": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "amountIn": "1000000",
  "slippage": 0.01
}
```

**Response:**
```json
{
  "success": true,
  "orderId": "cm123abc456def",
  "status": "pending", 
  "websocketUrl": "/ws",
  "message": "Order created and queued for processing"
}
```

### Get Order Status
```bash
GET /api/orders/:orderId
```

### WebSocket Connection
```javascript
const ws = new WebSocket('ws://localhost:3000/ws');

// Subscribe to specific order updates
ws.send(JSON.stringify({
  type: 'subscribe',
  orderId: 'cm123abc456def'
}));

// Listen for updates
ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Order update:', update);
};
```

## 🔄 Order Status Flow

```
pending → routing → building → submitted → confirmed ✅
                                     ↘️ failed ❌
```

- **pending**: Order received and queued
- **routing**: Comparing Raydium & Meteora prices  
- **building**: Building transaction
- **submitted**: Transaction broadcasted
- **confirmed**: Transaction successful + txHash
- **failed**: Something went wrong

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Check test coverage
npm test -- --coverage
```

## 📊 Mock Implementation

Currently uses **mock DEX services** that simulate:
- **Price variance**: 2-5% difference between DEXs
- **Network delays**: 200ms - 3s response times  
- **Realistic slippage**: 0-1% actual slippage
- **Transaction simulation**: Mock txHash generation

## 🔧 Development Scripts

```bash
npm run dev        # Start development server
npm run build      # Build TypeScript
npm run start      # Start production server
npm run lint       # Run ESLint
npm run format     # Format code with Prettier
npm run db:studio  # Open Prisma Studio
```

## 🐳 Docker Development

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f

# Stop services
docker compose down
```

## 📝 Environment Variables

```env
# Database
DATABASE_URL="postgresql://crypto_user:crypto_pass@localhost:5432/crypto_orders"

# Redis
REDIS_URL="redis://localhost:6379"

# Server
PORT=3000
NODE_ENV=development

# Queue Configuration
MAX_CONCURRENT_ORDERS=10
MAX_ORDERS_PER_MINUTE=100
MAX_RETRIES=3

# Mock Configuration
MOCK_MODE=true
MOCK_DELAY_MIN_MS=200
MOCK_DELAY_MAX_MS=3000
MOCK_PRICE_VARIANCE_PERCENT=5
```

## 🚀 Production Deployment

### Railway (Recommended)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway link
railway up
```

### Render
1. Connect GitHub repository
2. Add environment variables
3. Deploy automatically

## 🔮 Next Steps

### Real DEX Integration
To switch from mock to real Solana DEX integration:

1. **Install Solana dependencies**
```bash
npm install @solana/web3.js @raydium-io/raydium-sdk-v2 @meteora-ag/dynamic-amm-sdk
```

2. **Update environment**
```env
MOCK_MODE=false
SOLANA_RPC_URL="https://api.devnet.solana.com"
```

3. **Implement real DEX services** in `src/services/dexService.ts`

### Additional Order Types

**Limit Orders**: Execute when price reaches target
```javascript
{
  "orderType": "LIMIT",
  "targetPrice": "0.00001234"
}
```

**Sniper Orders**: Execute when new token launches  
```javascript
{
  "orderType": "SNIPER", 
  "tokenLaunchSignature": "signature123..."
}
```

## 🧪 Testing the System

### Manual Testing
1. Start the server: `npm run dev`
2. Open WebSocket connection in browser console
3. Submit orders via Postman/curl
4. Watch real-time updates in WebSocket

### Load Testing
```bash
# Test concurrent orders
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/orders/execute \
    -H "Content-Type: application/json" \
    -d '{"walletAddress":"11111111111111111111111111111111","orderType":"MARKET","tokenIn":"So11111111111111111111111111111111111111112","tokenOut":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","amountIn":"1000000"}' &
done
```

## 📚 Project Structure

```
src/
├── lib/           # Core utilities
│   ├── prisma.ts  # Database client
│   ├── redis.ts   # Redis connection
│   └── queue.ts   # BullMQ configuration
├── routes/        # API endpoints
│   └── orders.ts  # Order management
├── services/      # Business logic
│   └── dexService.ts # DEX integration (mock)
├── types/         # TypeScript definitions
│   └── index.ts
├── workers/       # Background job processors
│   └── orderWorker.ts
└── server.ts      # Main application entry
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details.