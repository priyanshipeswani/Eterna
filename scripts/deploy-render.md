# Render Deployment Configuration
# https://render.com

# Build Command
npm install && npm run build && npx prisma generate && npx prisma migrate deploy

# Start Command  
npm start

# Environment Variables to set in Render Dashboard:
# NODE_ENV=production
# DATABASE_URL=<automatically provided by Render PostgreSQL>
# REDIS_URL=<automatically provided by Render Redis>
# PORT=10000
# MAX_CONCURRENT_ORDERS=10
# MAX_ORDERS_PER_MINUTE=100
# MAX_RETRIES=3
# MOCK_MODE=true
# MOCK_DELAY_MIN_MS=200
# MOCK_DELAY_MAX_MS=3000
# MOCK_PRICE_VARIANCE_PERCENT=5

# Services to add in Render:
# 1. Web Service (this repository)
# 2. PostgreSQL Database
# 3. Redis Instance

# Deployment Instructions:
# 1. Connect GitHub repository to Render
# 2. Create PostgreSQL database service
# 3. Create Redis instance  
# 4. Create Web Service with above build/start commands
# 5. Set environment variables in web service
# 6. Deploy!