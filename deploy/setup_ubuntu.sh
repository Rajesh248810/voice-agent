#!/bin/bash
# Zomato AI Agent - Ubuntu 24.04 VPS Setup Script

set -e

echo "======================================"
echo "🚀 Starting OpenClaw Production Setup 🚀"
echo "======================================"

# 1. Update and Install base dependencies
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-pip python3-venv python3-dev libpq-dev postgresql postgresql-contrib nginx curl bash

# 2. Install Node.js & PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
# Add Puppeteer dependencies for WhatsApp Web
sudo apt install -y gconf-service libasound2 libatk1.0-0 libc6 libcairo2 libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgcc1 libgconf-2-4 libgdk-pixbuf2.0-0 libglib2.0-0 libgtk-3-0 libnspr4 libpango-1.0-0 libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 libxrender1 libxss1 libxtst6 ca-certificates fonts-liberation libnss3 lsb-release xdg-utils wget

# 3. Directories & Cloning
sudo mkdir -p /var/www/openclaw
sudo chown -R ubuntu:ubuntu /var/www/openclaw
echo "PLEASE RUN: git clone <your-repo.git> /var/www/openclaw"
echo "After cloning, run the rest of the commands manually:"

cat << 'EOF'

# 4. Backend Setup
cd /var/www/openclaw/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install gunicorn psycopg2-binary
python manage.py collectstatic --noinput
python manage.py migrate

# 5. Frontend Setup
cd /var/www/openclaw/frontend
npm install
npm run build

# 6. WhatsApp Microservice Setup
cd /var/www/openclaw/whatsapp_service
npm install
npx puppeteer browsers install chrome

# 7. Systemd & Nginx Configuration
sudo cp /var/www/openclaw/deploy/gunicorn.service /etc/systemd/system/
sudo systemctl start gunicorn
sudo systemctl enable gunicorn

sudo cp /var/www/openclaw/deploy/nginx.conf /etc/nginx/sites-available/openclaw
sudo ln -s /etc/nginx/sites-available/openclaw /etc/nginx/sites-enabled
sudo rm -f /etc/nginx/sites-enabled/default
sudo systemctl restart nginx

# 8. Start PM2 Apps
cd /var/www/openclaw/deploy
pm2 start ecosystem.config.js
pm2 save
pm2 startup

echo "Deployment pipeline configured!"
EOF
