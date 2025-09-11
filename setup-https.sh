#!/bin/bash

# SSL and HTTPS Setup Script for BookMySeat
# Domain: tititai.duckdns.org
# Token: 88177561-5dad-4d30-86c8-3b06a46e157b

DOMAIN="tititai.duckdns.org"
TOKEN="88177561-5dad-4d30-86c8-3b06a46e157b"

echo "🔒 Setting up SSL and HTTPS for $DOMAIN"

# Install required packages
apt update
apt install -y nginx certbot python3-pip

# Install certbot DNS plugin for DuckDNS
pip3 install certbot-dns-duckdns

# Create DuckDNS update script for IP updates
mkdir -p /etc/duckdns
cat > /etc/duckdns/duck.sh << EOF
#!/bin/bash
echo url="https://www.duckdns.org/update?domains=${DOMAIN%%.duckdns.org}&token=$TOKEN&ip=" | curl -k -o /etc/duckdns/duck.log -K -
EOF

chmod 700 /etc/duckdns/duck.sh

# Add to crontab to update IP every 5 minutes
(crontab -l 2>/dev/null; echo "*/5 * * * * /etc/duckdns/duck.sh >/dev/null 2>&1") | crontab -

# Update IP now
/etc/duckdns/duck.sh

echo "✅ DuckDNS IP update configured"

# Create DuckDNS credentials file for certbot
mkdir -p /etc/letsencrypt
cat > /etc/letsencrypt/duckdns.ini << EOF
dns_duckdns_token = $TOKEN
EOF

chmod 600 /etc/letsencrypt/duckdns.ini

# Get SSL certificate using DuckDNS DNS challenge
certbot certonly \
  --dns-duckdns \
  --dns-duckdns-credentials /etc/letsencrypt/duckdns.ini \
  --dns-duckdns-propagation-seconds 60 \
  -d $DOMAIN \
  --agree-tos \
  --non-interactive \
  --email admin@$DOMAIN

echo "✅ SSL certificate obtained"

# Copy nginx configuration
cp nginx.conf /etc/nginx/sites-available/tititai.duckdns.org

# Enable the site
ln -sf /etc/nginx/sites-available/tititai.duckdns.org /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test and start nginx
nginx -t
systemctl start nginx
systemctl enable nginx

# Set up auto-renewal
systemctl enable certbot.timer

echo ""
echo "🎉 SSL setup completed!"
echo "✅ Your app is now available at: https://$DOMAIN"
echo "🔄 SSL certificates will auto-renew"
echo "🔄 DuckDNS IP will auto-update every 5 minutes"
echo ""
echo "Test your setup:"
echo "curl -I https://$DOMAIN"
