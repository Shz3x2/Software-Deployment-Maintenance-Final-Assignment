# Todo List App

**Prerequisites:** [Docker](https://docs.docker.com/get-docker/) (with Docker Compose) for the full stack, or [Node.js 24](https://nodejs.org/) to run locally / run tests.

## Docker Compose (Full Stack)

```bash
git clone https://github.com/Shz3x2/Software-Deployment-Maintenance-Final-Assignment.git
cd Software-Deployment-Maintenance-Final-Assignment
docker compose up --build   # stop with: docker compose down
```

| Service | URL | Notes |
| --- | --- | --- |
| Frontend | http://localhost:3000 | Todo List UI |
| Backend API | http://localhost:8000 | `/health`, `/metrics`, `/api/todolist` |
| Grafana | http://localhost:3001 | Login: `admin` / `admin` |
| Prometheus | http://localhost:8080 | Scrapes backend `/metrics` |
| Loki | http://localhost:3100 | Backend JSON logs via Promtail |

## Run Locally & Tests

```bash
# Backend (port 8000) & tests
cd backend && npm install && npm test && npm start

# Frontend (port 3000, in a second terminal)
cd frontend && npm install && npm start
```

## Observability (Grafana)

Open http://localhost:3001 (`admin` / `admin`):
- **Metrics (Prometheus):** Open **Dashboards** or **Explore → Prometheus** (e.g. `http_requests_total`).
- **Logs (Loki):** Open **Explore → Loki** `{service="backend"}` or filter by level with `{service="backend", level="warn"}` / `level="error"`.

## CI/CD Pipeline

Push or open a PR to `main` to trigger [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`Build` → `Test` → `Package`) in the GitHub **Actions** tab.
