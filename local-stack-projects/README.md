# Local Stack Projects

This folder holds small local projects used to learn and experiment with DevOps tooling.

## Goals

- Centralize small technical stacks (API, Docker, Nginx, databases, cache).
- Provide a sandbox for tools and configuration.
- Keep reusable examples for later reference.

## Layout

| Path | Description |
|------|-------------|
| `api/` | Flask app (`app.py`), `requirements.txt`, `Dockerfile`. |
| `nginx/` | Test Nginx config; proxies `/api/` to the Flask service. |
| `docker-compose.yml` | Local orchestration of all services. |
| `.env` / `.env.example` | Ports and credentials (copy `.env.example` to `.env` and adjust). |

## Services

| Service | Image / build | Host port | Internal | Role |
|---------|----------------|-----------|----------|------|
| **nginx** | `nginx:1.27-alpine` | `${NGINX_PORT}` → container `80` | — | Reverse proxy; `/api/` → Flask upstream. |
| **api** | build `./api` | *(none by default)* | `${FLASK_RUN_PORT}` (default `5000`) | Flask API (e.g. `GET /api/health`). |
| **postgres** | `postgres:16-alpine` | *(not published)* | `5432` | PostgreSQL; credentials from env. |
| **redis** | `redis:7-alpine` | *(not published)* | `6379` | Redis with optional password; AOF enabled. |

Only **nginx** publishes a port to the host (`NGINX_PORT`, e.g. `8888` in a typical `.env`). The API and data stores are reachable from other containers on the `private_net` Docker network.

## Environment variables

Defined in `.env` (see `.env.example` for a template):

| Variable | Typical use |
|----------|-------------|
| `NGINX_PORT` | Host port for HTTP (Nginx listens on `80` inside the container). |
| `FLASK_ENV`, `FLASK_RUN_HOST`, `FLASK_RUN_PORT` | Flask runtime; `FLASK_RUN_PORT` must match what Nginx upstream uses (`api:5000` in `nginx/nginx.conf`). |
| `POSTGRES_*` | DB name, user, password, host `postgres`, port `5432`, and `POSTGRES_VOLUME_NAME` for the named volume. |
| `REDIS_*` | Host `redis`, port `6379`, optional `REDIS_PASSWORD` (empty disables auth in Redis). |
| `PRIVATE_NETWORK_NAME` | Docker bridge network name. |

## Useful commands

From `local-stack-projects/`:

```bash
# Copy env and edit secrets / ports
cp .env.example .env

# Build and start in the foreground
docker compose up --build

# Start detached
docker compose up -d --build

# Follow logs
docker compose logs -f

# Stop and remove containers (keeps volumes)
docker compose down

# Stop and remove containers + named volumes (wipes DB data)
docker compose down -v

# Rebuild only the API image after code changes
docker compose build api
docker compose up -d api
```

Quick checks:

```bash
# Through Nginx (replace port if NGINX_PORT is not 8888)
curl -s http://127.0.0.1:8888/api/health

# Exec into a container
docker compose exec api sh
docker compose exec postgres psql -U app_user -d app_db
```

## Use cases

- **Learning stack wiring**: See how Compose, env files, and a private network fit together.
- **Reverse proxy demo**: Nginx terminates HTTP and forwards `/api/` to Flask; extend with TLS or extra locations later.
- **API + data layer**: Postgres and Redis are ready for app code that uses them (the sample `app.py` is minimal; health check only).
- **Load / proxy testing**: Point a load generator (e.g. `hey`, `wrk`) at `http://localhost:<NGINX_PORT>/` or `/api/health` to exercise Nginx and the API.
