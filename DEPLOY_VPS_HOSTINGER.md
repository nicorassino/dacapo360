# Deploy VPS Hostinger - DaCapo360

Objetivo:
- Frontend (React PWA): `https://sistemasescolares3.com/dacapo360/`
- Backend (Node + Socket.io): `https://api.sistemasescolares3.com`

## 1) DNS

En el panel DNS del dominio crear:
- `A` -> `@` apunta a la IP del VPS
- `A` -> `www` apunta a la IP del VPS
- `A` -> `api` apunta a la IP del VPS

## 2) Preparar VPS

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

## 3) Clonar y dependencias

```bash
cd /var/www
sudo git clone <URL_REPO> dacapo360
sudo chown -R $USER:$USER /var/www/dacapo360
cd /var/www/dacapo360
git checkout prod/hostinger-vps-sistemasescolares3
npm install
cd client && npm install && npm run build && cd ..
```

## 4) Variables backend

Crear `/var/www/dacapo360/.env`:

```env
PORT=3000
CORS_ORIGIN=https://sistemasescolares3.com,https://www.sistemasescolares3.com
ADMIN_PASSWORD=dacapo2026
```

## 5) Ejecutar API con PM2

```bash
cd /var/www/dacapo360
pm2 start src/server.js --name dacapo-api
pm2 save
pm2 startup
```

Verificar:

```bash
pm2 status
curl http://127.0.0.1:3000/health
```

## 6) Nginx - sitio web

Archivo: `/etc/nginx/sites-available/sistemasescolares3-web`

```nginx
server {
    listen 80;
    server_name sistemasescolares3.com www.sistemasescolares3.com;

    root /var/www/dacapo360/client/dist;
    index index.html;

    location /dacapo360/ {
        try_files $uri $uri/ /dacapo360/index.html;
    }

    location = / {
        return 301 /dacapo360/;
    }
}
```

## 7) Nginx - API + WebSocket

Archivo: `/etc/nginx/sites-available/sistemasescolares3-api`

```nginx
server {
    listen 80;
    server_name api.sistemasescolares3.com;

    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 60s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Activar sitios:

```bash
sudo ln -s /etc/nginx/sites-available/sistemasescolares3-web /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/sistemasescolares3-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 8) SSL (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d sistemasescolares3.com -d www.sistemasescolares3.com
sudo certbot --nginx -d api.sistemasescolares3.com
```

## 9) Pruebas finales

- `https://api.sistemasescolares3.com/health` debe responder JSON.
- `https://sistemasescolares3.com/dacapo360/` debe abrir la app pública.
- `https://sistemasescolares3.com/dacapo360/admin` debe abrir el dashboard.
- Login admin con: `dacapo2026`

## 10) Actualización de versión

```bash
cd /var/www/dacapo360
git pull
git checkout prod/hostinger-vps-sistemasescolares3
npm install
cd client && npm install && npm run build && cd ..
pm2 restart dacapo-api
sudo systemctl reload nginx
```
