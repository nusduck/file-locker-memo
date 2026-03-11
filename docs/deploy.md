# Deployment

## Current local run command
From the project root:

```bash
cd /root/.openclaw/workspace/projects/file-locker-memo
cp .env.example .env   # first run only
npm install            # first run only
npm start
```

That launches the app with the package script:

```bash
node server.js
```

## Required env file / settings
Create a `.env` file in the project root.

Minimum required settings:

```env
APP_PASSWORD=replace-with-a-real-password
PORT=3000
# Optional: serve the app under a subpath instead of /
BASE_PATH=
```

Notes:
- `APP_PASSWORD` is the shared login password for the app. Do not leave it as `changeme`.
- `PORT` defaults to `3000` if omitted, but keeping it explicit in `.env` is clearer for service setup.
- `BASE_PATH` defaults to empty (`''`), which serves the app at `/`.
- For reverse-proxy subpath deployments like `https://cloud.kygoho.win/kits`, set `BASE_PATH=/kits`.
- The app now mounts routes, static assets, auth endpoints, API endpoints, and download links under that prefix automatically.

## Port used
- Default listen port: `3000`
- Local root URL: `http://127.0.0.1:3000` or `http://localhost:3000`
- Local subpath URL when `BASE_PATH=/kits`: `http://127.0.0.1:3000/kits`

## Persistent data paths
The app writes persistent state inside the project directory:

- SQLite database: `/root/.openclaw/workspace/projects/file-locker-memo/data/app.db`
- SQLite WAL side files (when active):
  - `/root/.openclaw/workspace/projects/file-locker-memo/data/app.db-wal`
  - `/root/.openclaw/workspace/projects/file-locker-memo/data/app.db-shm`
- Uploaded files: `/root/.openclaw/workspace/projects/file-locker-memo/data/uploads/`

If you want to preserve user content, back up the whole `data/` directory.

## Run as a long-lived local service on this machine
A simple systemd user service is the cleanest local always-on option.

### 1) Ensure the app runs manually first

```bash
cd /root/.openclaw/workspace/projects/file-locker-memo
cp .env.example .env   # if not already done
npm install
npm start
```

Once that works, stop it and install the service.

### 2) Create a systemd service file
Create `~/.config/systemd/user/file-locker-memo.service` with:

```ini
[Unit]
Description=File Locker Memo
After=network.target

[Service]
Type=simple
WorkingDirectory=/root/.openclaw/workspace/projects/file-locker-memo
EnvironmentFile=/root/.openclaw/workspace/projects/file-locker-memo/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
```

### 3) Enable and start it

```bash
systemctl --user daemon-reload
systemctl --user enable --now file-locker-memo.service
```

### 4) Check status and logs

```bash
systemctl --user status file-locker-memo.service
journalctl --user -u file-locker-memo.service -f
```

### 5) Keep it running after logout
If this machine should keep the service alive even when the user is not logged into a shell session:

```bash
loginctl enable-linger root
```

If you do not want to use systemd, a weaker but workable fallback is:

```bash
cd /root/.openclaw/workspace/projects/file-locker-memo
nohup npm start >> /root/.openclaw/workspace/projects/file-locker-memo/app.log 2>&1 &
```

Systemd is still preferred because it restarts on failure and gives you logs/status.

## What still blocks a true public production deployment
The app is runnable locally, but it is not yet ready to be exposed directly to the public internet.

Current blockers:

1. **Single shared-password auth only**
   - Authentication is just one shared `APP_PASSWORD` stored in `.env`.
   - There are no per-user accounts, password hashing, roles, or audit trails.

2. **No HTTPS / reverse proxy setup in the app docs**
   - Public deployment should sit behind a reverse proxy with TLS termination.
   - Running this app directly on the internet over plain HTTP would be unsafe.

3. **Cookie/auth hardening is minimal**
   - The login gate is cookie-based and local-first in spirit, but not hardened for internet exposure.
   - Public deployment would need stricter cookie settings and a review of session handling.

4. **Upload surface is not hardened for hostile traffic**
   - Public-facing file upload needs stronger validation, size limits, abuse controls, and storage/security review.

5. **No production operations layer yet**
   - No documented backup/restore procedure, retention policy, health checks, monitoring, or alerting.
   - Public service needs a clear recovery story for `data/app.db` and `data/uploads/`.

6. **No explicit internet-facing deployment topology**
   - There is no documented domain, TLS certificate path, reverse proxy config, firewall policy, or external storage strategy.

So the current practical status is:
- **Good for local/private use on this machine**
- **Not yet ready for true public production exposure without security and ops hardening**
