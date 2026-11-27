# Decoupled Deployment Architecture: Cloudflare Pages + Oracle Cloud

This project is architected with complete separation of concerns:
- **Frontend**: 100% Static React SPA on **Cloudflare Pages** (global CDN edge, zero server maintenance).
- **Backend**: High-performance Python FastAPI service on **Oracle Cloud Infrastructure (OCI)** VM.
- **Database**: Cloud-synced Firebase Firestore (directly accessed from client for saved voices & user presets).

---

## Part 1: Deploying Frontend to Cloudflare Pages

1. **Build Settings in Cloudflare Pages**:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Build Output Directory**: `dist`
   - **Node.js Version**: `20.x` or `22.x`

2. **Environment Variables** (Cloudflare Pages Dashboard -> Settings -> Environment Variables):
   - `VITE_API_URL`: `https://api.yourdomain.com` (Your Oracle backend domain)

3. **Routing & Fallback**:
   - `public/_redirects` is already included in the repository. It guarantees all SPA routes (`/tools/*`, `/about`, `/contact`) route smoothly to `/index.html 200` without 404s.

*(Optional Cloudflare Proxy)*: If you prefer Cloudflare to reverse-proxy API requests (to avoid CORS altogether), uncomment line 6 in `public/_redirects`:
```text
/api/*  https://api.yourdomain.com/api/:splat  200
```

---

## Part 2: Deploying Backend to Oracle Cloud (OCI)

### Step 1: Create an Oracle Compute Instance
1. In Oracle Cloud Console, navigate to **Compute -> Instances -> Create Instance**.
2. Select **Canonical Ubuntu 22.04 / 24.04** or **Oracle Linux**.
3. Shape:
   - **Always Free Ampere A1** (ARM, up to 4 OCPU, 24GB RAM) or **AMD VM.Standard.E2.1.Micro**.
4. In **Networking / VCN Security List**, add Ingress Rules for:
   - Port `80` (HTTP)
   - Port `443` (HTTPS)
   - Port `8000` (optional if using reverse proxy)

### Step 2: Open Ports in Ubuntu Firewall (iptables / ufw)
On Oracle Ubuntu instances, open OS-level firewall ports:
```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 8000 -j ACCEPT
sudo netfilter-persistent save
```

### Step 3: Run via Docker Compose
Clone the repo or copy the `/backend` folder to your Oracle VM:
```bash
cd backend
docker compose up -d --build
```
Your FastAPI API will be running on `http://<your-oracle-ip>:8000` with interactive Swagger docs at `http://<your-oracle-ip>:8000/docs`.

### Step 4: Automatic SSL with Caddy (Recommended)
Install Caddy for free auto-renewing HTTPS:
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
