#!/bin/bash
# Script de despliegue en VPS Ubuntu 22.04
# Ejecutar como root o con sudo

set -e

echo "==> Actualizando sistema"
apt-get update -y && apt-get upgrade -y

echo "==> Instalando dependencias del sistema"
apt-get install -y \
    python3.11 \
    python3.11-venv \
    python3-pip \
    tesseract-ocr \
    tesseract-ocr-spa \
    libtesseract-dev \
    libgl1-mesa-glx \
    libglib2.0-0 \
    wget \
    curl \
    nginx \
    certbot \
    python3-certbot-nginx

echo "==> Creando entorno virtual Python"
python3.11 -m venv /opt/sunarp-scraper/venv
source /opt/sunarp-scraper/venv/bin/activate

echo "==> Instalando dependencias Python"
pip install --upgrade pip
pip install -r requirements.txt

echo "==> Instalando Chromium para Playwright"
playwright install chromium
playwright install-deps chromium

echo "==> Copiando configuración"
cp .env.example .env
echo "EDITA /opt/sunarp-scraper/.env antes de iniciar el servicio"

echo "==> Configurando servicio systemd"
cat > /etc/systemd/system/sunarp-scraper.service << 'EOF'
[Unit]
Description=SUNARP Consulta Vehicular API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/sunarp-scraper
Environment=PATH=/opt/sunarp-scraper/venv/bin
ExecStart=/opt/sunarp-scraper/venv/bin/uvicorn api.main:app --host 0.0.0.0 --port 8000 --workers 2
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

echo "==> Configurando Nginx"
cat > /etc/nginx/sites-available/sunarp-scraper << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 10s;
    }
}
EOF

ln -sf /etc/nginx/sites-available/sunarp-scraper /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "==> Habilitando e iniciando servicio"
systemctl daemon-reload
systemctl enable sunarp-scraper
systemctl start sunarp-scraper

echo ""
echo "✓ Despliegue completado"
echo "  API disponible en: http://$(curl -s ifconfig.me)/api/v1"
echo "  Health check:      http://$(curl -s ifconfig.me)/api/v1/health"
echo "  Docs (Swagger):    http://$(curl -s ifconfig.me)/docs"
