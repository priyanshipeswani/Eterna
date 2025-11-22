#!/bin/bash

# Railway Deployment Script for Crypto Order Engine
echo "🚀 Deploying Crypto Order Engine to Railway..."

# Install Railway CLI if not installed
if ! command -v railway &> /dev/null; then
    echo "Installing Railway CLI..."
    npm install -g @railway/cli
fi

# Login to Railway (interactive)
echo "Please login to Railway..."
railway login

# Create new project or link existing
echo "Creating/linking Railway project..."
railway link

# Set environment variables
echo "Setting environment variables..."
railway variables set NODE_ENV=production
railway variables set PORT=3000
railway variables set MAX_CONCURRENT_ORDERS=10
railway variables set MAX_ORDERS_PER_MINUTE=100
railway variables set MAX_RETRIES=3
railway variables set MOCK_MODE=true
railway variables set MOCK_DELAY_MIN_MS=200
railway variables set MOCK_DELAY_MAX_MS=3000
railway variables set MOCK_PRICE_VARIANCE_PERCENT=5

# Add PostgreSQL database
echo "Adding PostgreSQL database..."
railway add postgresql

# Add Redis database  
echo "Adding Redis database..."
railway add redis

# Deploy the application
echo "Deploying application..."
railway up

# Show deployment info
echo "✅ Deployment complete!"
echo "Your app will be available at the Railway-provided URL"
echo "Check deployment status: railway status"
echo "View logs: railway logs"