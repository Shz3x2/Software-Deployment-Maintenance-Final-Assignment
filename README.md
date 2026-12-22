# Todo List App — How to Run

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (with Docker Compose) to run the full stack
- [Node.js 24](https://nodejs.org/) (only needed to run locally or run tests outside Docker)

---

## Run Everything with Docker Compose

Clone the repository and start all services (`backend`, `frontend`, `prometheus`, `loki`, `promtail`, `grafana`):

```bash
git clone https://github.com/Shz3x2/Software-Deployment-Maintenance-Final-Assignment.git
cd Software-Deployment-Maintenance-Final-Assignment
docker compose up --build
```

Once started:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000 (health check: http://localhost:8000/health, metrics: http://localhost:8000/metrics)
- **Grafana:** http://localhost:3001 (login: `admin` / `admin`)
- **Prometheus:** http://localhost:8080
- **Loki:** http://localhost:3100

Stop everything:

```bash
docker compose down
```

---

## Run Locally (Without Docker)

Start the backend:

```bash
cd backend
npm install
npm start
```

In a second terminal, start the frontend:

```bash
cd frontend
npm install
npm start
```

Open http://localhost:3000 in your browser.

---

## Run Automated Tests

```bash
cd backend
npm install
npm test
```

---

## View Metrics & Logs in Grafana (Prometheus & Loki)

1. With Docker Compose running, open **Grafana** at http://localhost:3001 (`admin` / `admin`).
2. **Metrics (Prometheus):**
   - Open **Dashboards** to view request count and response time panels, or go to **Explore** → select **Prometheus** (or open Prometheus directly at http://localhost:8080).
   - Example query: `http_requests_total`
3. **Logs (Loki):**
   - Go to **Explore** → select **Loki** (pre-configured automatically).
   - Query backend logs:
     - All logs: `{service="backend"}`
     - Filter by level: `{service="backend", level="warn"}` or `{service="backend", level="error"}`

---

## Run the CI/CD Pipeline

Push or open a pull request to `main` on GitHub. GitHub Actions automatically runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`Build` → `Test` → `Package (Docker Build)`), viewable under the **Actions** tab.
