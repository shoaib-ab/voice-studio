# Decoupled Deployment Architecture: Cloudflare Pages + Oracle Cloud

- **Frontend**: 100% Static React SPA on **Cloudflare Pages** (`npm run build` -> `dist`).
- **Backend**: Unified Python FastAPI service on **Oracle Cloud Infrastructure (OCI)** VM (`backend/`).

---

## Part 1: Deploying Frontend to Cloudflare Pages

1. **Build Settings in Cloudflare Pages**:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Build Output Directory**: `dist`
   - **Node.js Version**: `20.x` or `22.x`

2. **Environment Variables** (Cloudflare Pages Dashboard -> Settings -> Environment Variables):
   - `VITE_API_URL`: `https://api.yourdomain.com` (Your Oracle backend HTTPS URL, no trailing slash)

3. **Routing & Fallback**:
   - `public/_redirects` routes all SPA routes (`/tools/*`, `/about`, `/contact`) to `/index.html 200`.

---

## Part 2: Deploying Backend to Oracle Cloud (OCI)

### Step 1: Open Ports in Oracle VCN & Ubuntu Firewall
Add Ingress Rules for ports `80` and `443` (and `8000` for testing) in OCI VCN Security List, and on the Ubuntu VM:
```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 8000 -j ACCEPT
sudo netfilter-persistent save
```

### Step 2: Configure `.env` and Run Docker Compose
```bash
cd backend
cp .env.example .env
# Edit .env with GEMINI_API_KEY and ALLOWED_ORIGINS
docker compose up -d --build
```
Your FastAPI API will be running on `http://<your-oracle-ip>:8000/api/health`.

### Step 3: Automatic SSL with Caddy (Recommended)
```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install caddy

# Edit /etc/caddy/Caddyfile:
# api.yourdomain.com {
#     reverse_proxy localhost:8000
# }

sudo systemctl restart caddy
```
Now `https://api.yourdomain.com` is live with valid SSL!
