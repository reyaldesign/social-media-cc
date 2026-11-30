# Going live

Needs: a VPS with Docker + Docker Compose, and a DNS **A record** for the subdomain pointing at the VPS IP.

1. **Get the code** on the VPS from the Reyal GitHub repo:
   `git clone https://github.com/reyaldesign/social-media-cc.git /opt/smcc` (once the repo is private, add a read-only deploy key and clone over SSH instead).
2. **Secrets** on the VPS: `cd /opt/smcc && cp .env.production.example .env.production`, then fill with fresh values:
   `openssl rand -base64 32` for AUTH_SECRET, POSTGRES_PASSWORD, LOCAL_LOGIN_PASSWORD (use a long one, the site is public);
   `openssl rand -hex 32` for ENCRYPTION_KEY. Add the Anthropic key. `chmod 600 .env.production`.
3. **Firewall**: allow only 22, 80, 443 (`ufw allow 22,80,443/tcp && ufw enable`).
4. **Start**: `docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build`
5. **Load your data** (from this PC, after step 4):
   `docker compose exec -T db pg_dump -U smcc smcc --data-only --inserts > data.sql` then copy `data.sql` to the VPS and run
   `docker compose -f docker-compose.prod.yml --env-file .env.production exec -T db psql -U smcc smcc < data.sql`
6. **Open** https://your-subdomain (the certificate is issued automatically on first visit, give it a minute).
7. **Backups** (daily cron): `docker compose -f docker-compose.prod.yml --env-file .env.production exec -T db pg_dump -U smcc smcc | gzip > /opt/backups/smcc-$(date +%F).sql.gz`

**Update later**: push from your PC, then on the VPS:
`cd /opt/smcc && git pull && docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build`
