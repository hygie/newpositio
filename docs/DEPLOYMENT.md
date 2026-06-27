# Positio — Deployment (VPS, Docker Compose)

Target: Ubuntu 22.04+ VPS with Docker. Steps below take you from a fresh server
to a running Positio.

## 1. Prepare the VPS

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ufw
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable
```

## 2. Install Docker

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"   # re-login afterwards
docker compose version
```

## 3. Clone the repository

```bash
sudo mkdir -p /opt/positio && sudo chown "$USER" /opt/positio
git clone <your-repo-url> /opt/positio
cd /opt/positio
```

## 4. Configure environment

```bash
cp .env.example .env
# Edit .env: set strong POSTGRES_PASSWORD, ADMIN_SECRET, CRON_SECRET,
# NEXT_PUBLIC_APP_URL (your domain), and keep DATA_SOURCE=mock for first boot.
```

Never commit `.env` (it is git-ignored).

## 5. DNS

Point an `A` record for your domain (e.g. `positio.example.com`) to the VPS IP.
Edit `infra/Caddyfile` and replace `positio.example.com` with your domain.

## 6. Launch

```bash
docker compose -f infra/docker-compose.yml up -d --build
# With TLS reverse proxy:
docker compose -f infra/docker-compose.yml --profile proxy up -d --build
```

## 7. Initialise PostgreSQL & data

```bash
C="docker compose -f infra/docker-compose.yml"
$C exec pipeline positio db migrate
$C exec pipeline positio db seed-markets

# Phase 1 — mock data (no API key):
$C exec pipeline positio ingest --mock
$C exec pipeline positio compute
$C exec pipeline positio generate-narratives

# Phase 2 — real CFTC (free):
$C exec pipeline positio ingest-cot-history
$C exec pipeline positio compute
$C exec pipeline positio generate-narratives
```

Check: open `https://your-domain/fr` and `https://your-domain/api/health`.

## 8. Weekly cron (real data)

```bash
crontab -e
# Friday 21:30 UTC + Saturday retry
30 21 * * 5 /opt/positio/scripts/run-weekly-ingestion.sh >> /var/log/positio-weekly.log 2>&1
30 12 * * 6 /opt/positio/scripts/run-weekly-ingestion.sh >> /var/log/positio-weekly.log 2>&1
```

For Phase 3 prices add:
```bash
30 22 * * 1-5 /opt/positio/scripts/run-daily-prices.sh >> /var/log/positio-prices.log 2>&1
```

## 9. Backups

```bash
# Nightly backup at 02:00
0 2 * * * /opt/positio/scripts/backup-db.sh >> /var/log/positio-backup.log 2>&1
```

Restore: `scripts/restore-db.sh backups/positio-YYYYmmdd-HHMMSS.sql.gz`.

## 10. Logs & updates

```bash
docker compose -f infra/docker-compose.yml logs -f web
docker compose -f infra/docker-compose.yml logs -f pipeline

# Update:
cd /opt/positio && git pull
docker compose -f infra/docker-compose.yml up -d --build
docker compose -f infra/docker-compose.yml exec pipeline positio db migrate
```

## Security

- Strong secrets in `.env`; never commit it.
- `ADMIN_SECRET` protects `/api/admin/*`.
- Caddy adds TLS + security headers. The Next.js server runs as a non-root user.
- Inputs are validated; production responses never leak stack traces.
