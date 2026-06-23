# Choco Dubai Penalty Shootout

HTML5 penalty shootout mini-game — pick a product as goalkeeper, score 15 goals in 60 seconds, win and claim your gift.

## Run locally

```bash
python server.py
```

Open `http://localhost:8765/index.html`

## Deploy on Hostinger VPS (from GitHub)

### 1. Clone on the server

```bash
ssh root@YOUR_VPS_IP
apt install -y git python3 nginx
git clone https://github.com/YOUR_USER/choco-shootout.git /var/www/choco-shootout
cd /var/www/choco-shootout
```

### 2. Email config (prize claims)

```bash
cp config/email.example.json config/email.json
nano config/email.json   # add SMTP password
```

### 3. Install service

```bash
bash deploy/install-from-github.sh https://github.com/YOUR_USER/choco-shootout.git
```

Or one-liner after first clone:

```bash
sudo bash /var/www/choco-shootout/deploy/install-from-github.sh https://github.com/YOUR_USER/choco-shootout.git
```

### 4. Nginx + SSL

```bash
cp deploy/nginx-choco-shootout.conf /etc/nginx/sites-available/choco-shootout
# Edit server_name to your subdomain (e.g. game.kingdomdatesuae.com)
ln -s /etc/nginx/sites-available/choco-shootout /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d game.yourdomain.com
```

### 5. Shopify link

`https://game.yourdomain.com/index.html`

### Update after code changes

```bash
cd /var/www/choco-shootout && git pull && systemctl restart choco-shootout
```

## Project structure

- `index.html` — game UI
- `js/` — game logic, products, claim form
- `assets/` — stadium background, ball, product images
- `server.py` — static files + `/api/claim` email endpoint
- `config/email.json` — SMTP settings (not in git)
