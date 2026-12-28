# Hosting Stonx on a Raspberry Pi with Docker and Tailscale (port 2119)

This tutorial sets up Stonx on a Raspberry Pi so you can use it privately from your phone or laptop — at home or anywhere — through Tailscale. Stonx runs in Docker on port **2119** and is published **only on the Pi’s Tailscale IP**, so it is not exposed to your local network or the public internet.

```
Phone / laptop  ──►  Tailscale app  ──►  encrypted tailnet  ──►  Raspberry Pi :2119  ──►  Docker container (Stonx + SQLite volume)
```

No domain, TLS certificate, reverse proxy, or router port forwarding is needed.

> **Stonx has no login screen.** It is a single-user local app. Treat your tailnet as the authentication layer and never forward port 2119 on your router.

---

## What you need

- A **Raspberry Pi 4 or 5** with at least **2 GB RAM** (4 GB or more makes the first Rust build much faster) and a 16 GB+ microSD card or USB SSD.
  - A Pi Zero 2 W is 64-bit capable, but compiling Rust inside Docker may be too slow or run out of memory. Pi 4/5 is strongly recommended.
- **Raspberry Pi OS Lite (64-bit)** installed with Raspberry Pi Imager. Set hostname, username, Wi-Fi, and SSH in Imager’s settings before writing the card.
- A free **Tailscale** account and the Tailscale app on the phone/laptop you want to use.
- The Stonx project folder (containing `Dockerfile`, `docker-compose.yml`, and `.env.example`) on your computer, or in a Git repository you can clone.
- An internet connection on the Pi (for package downloads, Docker image pulls, and market-data APIs).

---

## Step 1 — Prepare the Pi

Boot the Pi, wait about a minute, then connect from your computer:

```bash
ssh pi@raspberrypi.local
```

If `raspberrypi.local` does not resolve, use the Pi’s LAN IP address from your router’s device list.

Update the system and install two small tools:

```bash
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y curl git
```

Reboot if the kernel or firmware was updated, then reconnect.

---

## Step 2 — Install Docker Engine and the Compose plugin

The official Docker convenience script installs Docker Engine, the `docker compose` plugin, and the systemd service on Raspberry Pi OS (64-bit).

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

Log out of SSH and back in (or run `newgrp docker`) so your user can talk to the Docker daemon without `sudo`. Verify:

```bash
newgrp docker
docker --version
docker compose version
sudo systemctl enable --now docker
```

Use `docker compose` (with a space), not the older `docker-compose`.

---

## Step 3 — Install and join Tailscale

Tailscale creates a private encrypted network (a “tailnet”) with stable `100.x.y.z` addresses and MagicDNS names.

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

`sudo tailscale up` prints a sign-in URL. Open it in a browser on any device, sign in, and approve the Pi.

Install the Tailscale app on your phone and laptop and sign in with the **same account**. Back on the Pi:

```bash
tailscale status
tailscale ip -4
```

- `tailscale ip -4` prints something like `100.64.0.10`. You will need it in Step 5.
- Optionally enable **MagicDNS** in the Tailscale admin console. Then `http://raspberrypi:2119` (or `http://raspberrypi.<your-tailnet>.ts.net:2119`) also works.
- Tailscale IPs are normally stable per device. If you re-register the Pi, update `STONX_BIND_IP` in `.env` and recreate the container.

---

## Step 4 — Copy the Stonx project to the Pi

From your computer, open a terminal in the Stonx project folder (the one containing `Dockerfile` and `docker-compose.yml`):

```bash
# Run this on your computer, from the Stonx project folder:
scp -r . pi@raspberrypi.local:~/stonx
```

Or clone your Git repository directly on the Pi:

```bash
cd ~
git clone <your-repo-url> stonx
cd ~/stonx
```

On the Pi, confirm the files are there:

```bash
cd ~/stonx
ls -1
```

You should see `Dockerfile`, `docker-compose.yml`, `.env.example`, `src/`, `static/`, and `samples/`.

---

## Step 5 — Configure `.env`

Create your environment file and open it in nano:

```bash
cd ~/stonx
cp .env.example .env
nano .env
```

Set `STONX_BIND_IP` to the address from `tailscale ip -4`. The file should look like this:

```dotenv
STONX_BIND_IP=100.64.0.10
STONX_PORT=2119
TZ=Europe/Berlin
```

- **`STONX_BIND_IP`** — the host interface where Docker publishes port 2119. Setting the Tailscale IP keeps Stonx private to your tailnet.
- **`STONX_PORT`** — the host port. Keep `2119` so the address is exactly `http://<tailscale-ip>:2119`.
- **`TZ`** — timezone used for “this month” cash flow summaries and seeded demo dates. Use your own IANA timezone if you are not in Central Europe.

In nano: save with `Ctrl+O`, press `Enter`, then exit with `Ctrl+X`.

> **Security warning:** Setting `STONX_BIND_IP=0.0.0.0` publishes port 2119 on every network interface, including your LAN. Only do that on a network you trust, since Stonx has no password.

---

## Step 6 — Build and start the container

Run Compose from `~/stonx`:

```bash
cd ~/stonx
docker compose up -d --build
docker compose ps
docker compose logs --tail=50
```

- The **first build** compiles the Rust backend inside the container and can take **10–25 minutes** on a Raspberry Pi 4/5. Later builds reuse cached layers and are much faster.
- `docker compose ps` should show the `stonx` service as `running` (and later `healthy`).
- The log should print `Stonx 0.1.0 is running at http://0.0.0.0:2119`.
- Leave the log view with `Ctrl+C`; the container keeps running in the background.

Check the API from the Pi itself:

```bash
curl http://$(tailscale ip -4):2119/api/health
```

Expected output:

```json
{"status":"ok","app":"Stonx","base_currency":"EUR","providers":["Onvista","OpenFIGI","Yahoo Finance","justETF","Frankfurter (ECB)"],"version":"0.1.0"}
```

---

## Step 7 — Open Stonx from your phone or laptop

Make sure Tailscale is connected on the device you are using, then open:

```
http://<tailscale-ip>:2119
```

For example: `http://100.64.0.10:2119` (or `http://raspberrypi:2119` with MagicDNS).

- The first launch seeds a demo portfolio, watchlist, bank accounts, and four months of cash flow so every page has data.
- Go to **Settings → Clear all data** when you want an empty workspace for your own portfolio and accounts.
- On a phone, use the browser menu **“Add to Home Screen”** for an app-like shortcut. Plain `http://` is fine because Tailscale encrypts traffic end to end.
- Only devices signed in to your tailnet can reach port 2119 when `STONX_BIND_IP` is the Tailscale IP.

---

## Step 8 — Day-2 operations

### Everyday commands

```bash
cd ~/stonx
docker compose ps
docker compose logs -f --tail=100
docker compose restart
docker compose down
docker compose up -d
```

### Update Stonx

1. Copy the new project files over `~/stonx` (or `git pull` on the Pi).
2. Rebuild and restart:

```bash
cd ~/stonx
docker compose up -d --build
```

Your data stays in the `stonx-data` Docker volume. Run `docker compose up -d --build` again after changing `.env` so the port binding and timezone are reapplied.

### Back up your data

Your workspace lives in the Docker volume **`stonx-data`** at `/data/stonx.db` (SQLite). Rebuilding or recreating the container keeps the volume. To create a portable archive in `~/stonx`:

```bash
cd ~/stonx
docker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'tar czf /backup/stonx-backup.tar.gz -C /data .'
```

### Restore a backup

```bash
cd ~/stonx
docker compose down
docker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'rm -rf /data/* && tar xzf /backup/stonx-backup.tar.gz -C /data'
docker compose up -d
```

### Auto-start after reboot

Docker and Tailscale both run as systemd services and start at boot. Compose uses `restart: unless-stopped`, so the Stonx container comes back automatically. After a reboot, allow about 30 seconds, then reload the page. Check with:

```bash
docker compose ps
tailscale status
```

---

## Troubleshooting

### “permission denied while trying to connect to the Docker daemon socket”

Your user is not in the `docker` group yet. Run `newgrp docker`, or log out of SSH and back in. As a quick test you can also prefix commands with `sudo`.

### The page will not open on my phone or laptop

- Check that the Tailscale app is connected on that device and signed in to the same tailnet as the Pi. `tailscale status` on the Pi should list the device.
- On the Pi, run `docker compose ps` and `curl http://$(tailscale ip -4):2119/api/health`.
- Make sure `STONX_BIND_IP` in `.env` exactly matches `tailscale ip -4`, then run `docker compose up -d` to apply it.
- If UFW is enabled, allow the tailnet interface: `sudo ufw allow in on tailscale0 to any port 2119 proto tcp`.
- Use `http://`, not `https://`, unless you configured your own TLS proxy.
- Try the Tailscale IP instead of the MagicDNS name to rule out name resolution.

### “address already in use” on port 2119

Another process is using the host port. Find it with `sudo ss -ltnp | grep :2119`. Stop that service, or change `STONX_PORT` in `.env` (for example to `2120`), run `docker compose up -d`, and open `http://<tailscale-ip>:2120`. The container port stays 2119.

### The Docker build is slow or gets killed

Compiling Rust on a Pi needs RAM. Close other services, use a Pi 4/5 with 4 GB or more, and add swap space (for example via `sudo raspi-config` → Performance → Advanced Options → Swap Size). Then run `docker compose up -d --build` again; Docker resumes from cached layers. Later starts do not rebuild.

### Prices, search, or a holding show “Unavailable”

Stonx combines free public sources: Onvista for search, OpenFIGI for listings, Yahoo Finance for quotes, history, and shareholder data, justETF for ETF holdings and country/sector weights, and Frankfurter for ECB FX rates. Those services can rate-limit or briefly be unreachable.

- Quotes are cached for 5 minutes and history for 30 minutes; cached prices show a **cached** badge. Fund composition and shareholder data are cached for 24 hours.
- Missing fund composition (common for actively managed funds) or missing shareholder details for some exchanges are expected limitations, not a setup error; the asset page marks them as unavailable.
- Check `docker compose logs --tail=100` for provider warnings.
- Make sure the Pi has internet access (`curl -I https://query1.finance.yahoo.com`).
- Try again later; free providers occasionally throttle bursts.

### PDF import says no text was found

Stonx reads text-based PDFs and does not perform OCR on scans. Export the statement directly as PDF from your bank or broker, and remove any password protection first. You can download fictional sample PDFs from the **PDF import** page to verify the flow.

### I changed `.env` but nothing changed

Recreate the container so Compose re-reads the file:

```bash
cd ~/stonx
docker compose up -d
```

If the port mapping changed, Compose will recreate the container automatically. Verify with `docker compose ps`.

### The Tailscale IP changed

Update `STONX_BIND_IP` in `~/stonx/.env` with the new output of `tailscale ip -4`, then run `docker compose up -d`. MagicDNS names avoid this problem.

### “invalid IP address” or the container exits right after start

`STONX_BIND_IP` in `.env` is probably not an IP address that exists on the Pi. Run `tailscale ip -4` and copy that exact IPv4 address. If you do not want Tailscale yet, use `STONX_BIND_IP=127.0.0.1` for local access only, or `0.0.0.0` for LAN access (not recommended without a login).

---

## Security notes

- **No login by design.** Stonx is a single-user local app. Its protection is the tailnet, not a password.
- **Never port-forward 2119** on your router and do not expose it through a public reverse proxy.
- **Bind to the Tailscale IP** with `STONX_BIND_IP` so the container is not listening on your LAN.
- **Tailscale ACLs** can limit which users or devices in your tailnet may reach the Pi on port 2119.
- **Back up the database** before updates. Statements and portfolio data in `stonx.db` are sensitive.
- **Clear the demo data** in Settings before entering real financial data. The demo workspace is fictional.

---

## Quick reference

```bash
# On the Raspberry Pi (Raspberry Pi OS 64-bit)
sudo apt update && sudo apt install -y curl git
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
# Copy the Stonx folder to ~/stonx, then:
cd ~/stonx && cp .env.example .env
nano .env    # set STONX_BIND_IP to the output of: tailscale ip -4
docker compose up -d --build
```

| Item | Value |
| --- | --- |
| Host port | `2119` (`STONX_PORT`) |
| Container port | `2119` (`STONX_ADDR=0.0.0.0:2119`) |
| Database path in container | `/data/stonx.db` (`STONX_DB_PATH`) |
| Docker volume | `stonx-data` (fixed name) |
| App URL | `http://<tailscale-ip>:2119` |
| Restart policy | `unless-stopped` |
| Health check | `GET /api/health` |
| Backup archive | `./stonx-backup.tar.gz` via the `alpine` one-liner above |
