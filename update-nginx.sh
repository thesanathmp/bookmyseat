#!/bin/bash

# Update nginx configuration on server

SERVER_IP="45.130.164.187"
SERVER_USER="root"
SERVER_PASSWORD="1234567890@Qwe"

echo "🔧 Updating nginx configuration..."

# Copy nginx config to server
sshpass -p "$SERVER_PASSWORD" scp -o StrictHostKeyChecking=no nginx.conf "$SERVER_USER@$SERVER_IP:/etc/nginx/sites-available/tititai.duckdns.org"

# Test and reload nginx
sshpass -p "$SERVER_PASSWORD" ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << 'EOF'
nginx -t && systemctl reload nginx
EOF

echo "✅ Nginx configuration updated"
