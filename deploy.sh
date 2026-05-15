#!/bin/bash
# deploy.sh - Run this on your VPS to deploy the app

set -e

echo "🚀 FreelanceHub Deployment Script"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    curl -fsSL https://get.docker.com | sh
    sudo usermod -aG docker $USER
fi

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "Installing Docker Compose..."
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
        -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
fi

# Create .env if not exists
if [ ! -f .env ]; then
    echo "⚠️  .env not found! Copying from .env.example"
    cp .env.example .env
    echo "⚠️  Please edit .env with your actual values before continuing!"
    exit 1
fi

echo "📦 Building and starting services..."
docker-compose pull
docker-compose build --no-cache
docker-compose up -d

echo "⏳ Waiting for services..."
sleep 10

echo "🔍 Health check..."
curl -f http://localhost:8000/api/health && echo "✅ Backend OK" || echo "❌ Backend failed"
curl -f http://localhost:3000 && echo "✅ Frontend OK" || echo "❌ Frontend failed"

echo ""
echo "✅ Deployment complete!"
echo "   Frontend: http://$(curl -s ifconfig.me)"
echo "   Backend API: http://$(curl -s ifconfig.me)/api/docs"
echo ""
echo "📝 To view logs: docker-compose logs -f"
echo "🔄 To restart: docker-compose restart"
echo "🛑 To stop: docker-compose down"
