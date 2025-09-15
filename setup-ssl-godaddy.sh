#!/bin/bash

# SSL Setup for tititai.com (GoDaddy Domain)
# This script sets up SSL certificates for your custom domain

DOMAIN="tititai.com"
SERVER_IP="45.130.164.187"
SERVER_USER="root"
SERVER_PASSWORD="1234567890@Qwe"

echo "🔒 Setting up SSL for $DOMAIN"

# Deploy the SSL setup to server
sshpass -p "$SERVER_PASSWORD" ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << EOF
set -e

echo "🔧 Installing SSL for $DOMAIN..."

# Stop app temporarily
cd /opt/bookmyseat
docker-compose stop app

# Install certbot if not present
if ! command -v certbot &> /dev/null; then
    apt update
    apt install -y certbot python3-certbot-nginx
fi

# Get SSL certificate using HTTP challenge
certbot certonly \
  --standalone \
  --agree-tos \
  --non-interactive \
  --email admin@$DOMAIN \
  -d $DOMAIN \
  -d www.$DOMAIN

echo "✅ SSL certificate obtained"

# Update nginx configuration
cat > /etc/nginx/sites-available/$DOMAIN << 'NGINXEOF'
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;
    return 301 https://$DOMAIN\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name $DOMAIN www.$DOMAIN;

    ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;

    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-SHA256:ECDHE-RSA-AES256-SHA384;
    ssl_prefer_server_ciphers on;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # Proxy to the app running on port 3001
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Increase timeouts for better stability
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
NGINXEOF

# Remove old configurations
rm -f /etc/nginx/sites-enabled/default
rm -f /etc/nginx/sites-enabled/tititai.duckdns.org

# Enable new site
ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/

# Test nginx configuration
nginx -t

# Start services
systemctl reload nginx
cd /opt/bookmyseat
docker-compose start app

echo "🎉 SSL setup completed!"
echo "✅ Your app is now available at: https://$DOMAIN"
echo "✅ Redirects from: https://www.$DOMAIN"

EOF

echo "🌐 Testing the domain..."
sleep 5
curl -I https://$DOMAIN || echo "⚠️  Domain might still be propagating..."

echo ""
echo "🎉 Setup complete!"
echo "📱 Test your app: https://$DOMAIN"
echo "📱 Test with www: https://www.$DOMAIN"
