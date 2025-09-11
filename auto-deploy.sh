#!/bin/bash

set -e

SERVER_IP="45.130.164.187"
SERVER_USER="root"
SERVER_PASSWORD="1234567890@Qwe"
SERVER_PASSWORD="1234567890@Qwe"
APP_DIR="/opt/bookmyseat"

echo "🚀 Deploying BookMySeat to $SERVER_IP"

# Install sshpass if needed
if ! command -v sshpass &> /dev/null; then
    if [[ "$OSTYPE" == "darwin"* ]]; then
        brew install hudochenkov/sshpass/sshpass
    else
        sudo apt-get update && sudo apt-get install -y sshpass
    fi
fi

# Copy files to server
echo "📤 Uploading files..."
sshpass -p "$SERVER_PASSWORD" rsync -avz --delete \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude '.next' \
    --exclude '.env.local' \
    -e "ssh -o StrictHostKeyChecking=no" \
    ./ "$SERVER_USER@$SERVER_IP:$APP_DIR/"

# Deploy on server
echo "🔧 Deploying on server..."
sshpass -p "$SERVER_PASSWORD" ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << 'EOF'
cd /opt/bookmyseat

# Install Docker
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com | sh
    systemctl enable docker && systemctl start docker
fi

if ! command -v docker-compose &> /dev/null; then
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
fi

# Create environment file
if [ ! -f ".env" ]; then
    cat > .env << 'ENVEOF'
DATABASE_URL="mongodb://admin:adminpassword@mongodb:27017/bookmyseat?authSource=admin"
JWT_SECRET="BookMySeat2025SecureJWTKey$#@789XYZ"
NEXT_PUBLIC_APP_URL="https://tititai.duckdns.org"
NODE_ENV=production
PORT=3001
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=adminpassword
MONGO_INITDB_DATABASE=bookmyseat
ENVEOF
fi

# Deploy
docker-compose down 2>/dev/null || true
docker system prune -f
docker-compose build --no-cache
docker-compose up -d mongodb mongodb

# Wait for MongoDB
# echo "⏳ Waiting for MongoDB to be ready..."
# until docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; do
#     echo "  Waiting for MongoDB..."
#     sleep 2
# done
# echo "✅ MongoDB is ready"

# Start app container
echo "🚀 Starting app container..."
docker-compose up -d app

# Check if app container is running
sleep 5
if ! docker-compose ps app | grep -q "Up"; then
    echo "❌ App container failed to start. Checking logs..."
    docker-compose logs app
    exit 1
fi

# Wait for app to respond
# echo "⏳ Waiting for app to be ready..."
# for i in {1..30}; do
#     if curl -f http://localhost:3001 > /dev/null 2>&1; then
#         echo "✅ App is responding"
#         break
#     fi
#     echo "  Attempt $i/30: Waiting for app..."
#     sleep 5
#     if [ $i -eq 30 ]; then
#         echo "❌ App failed to respond after 30 attempts"
#         echo "Container status:"
#         docker-compose ps
#         echo "App logs:"
#         docker-compose logs app
#         exit 1
#     fi
# done

# Configure firewall
ufw allow 3001/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable

echo ""
echo "✅ Deployment completed"
EOF

echo "🎉 SUCCESS! App is live at: http://$SERVER_IP:3001"
echo ""
echo "🔒 To enable HTTPS with your domain:"
echo "1. Copy setup-https.sh to server: scp setup-https.sh root@$SERVER_IP:~/"
echo "2. Run on server: ./setup-https.sh"
echo "3. Your app will be available at: https://tititai.duckdns.org"
