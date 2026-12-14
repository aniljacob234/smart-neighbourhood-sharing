# Smart Neighbourhood Item Sharing Platform (ShareHood)

A full-stack web application built for the **DevOps Lab Open-Ended Experiment (OEE)** enabling neighbours in a residential community to lend, rent, borrow, and track everyday household items — packaged with Docker and automated through a **GitHub → Jenkins → Docker Build → Trivy Security Scan → Docker Run** CI/CD pipeline.

---

## Tech Stack

- **Frontend:** React.js (Vite) + custom responsive CSS
- **Backend:** Node.js + Express.js
- **Database:** SQLite (`better-sqlite3`) with automatic schema initialization and demo data seeding
- **Authentication:** JWT (`jsonwebtoken`) + password hashing (`bcryptjs`)
- **DevOps & Security:** Docker, `.dockerignore`, Jenkins (`Jenkinsfile`), Trivy image scanner, `/api/health` endpoint

---

## Core Application Features

1. **User Registration & Login:** Create a new neighbour account or use one-click demo logins.
2. **Neighbourhood Dashboard:** Live community stats (available items, total shared items, active borrowings, active neighbours) and item grid.
3. **Lend & Rent Listings:** Add items for **Free Lend** or **Rent** (with daily rate in ₹), condition, and pickup location; remove your own available items.
4. **Search & Category Filtering:** Search across title, description, owner, and location; filter by listing type, availability, and the 5 categories:
   - `Tools`
   - `Books`
   - `Sports Equipment`
   - `Electronics`
   - `Household Appliances`
5. **Borrowing Requests (Approve / Reject):** Request items with start & return dates; owners can approve, reject, or view competing requests; borrowers can cancel pending requests.
6. **Borrowing & Return-Date Management:** Track due dates, detect overdue loans automatically, edit return dates, and mark items as returned to restore availability.
7. **Borrowing History & Notifications:** Full exchange history table and real-time in-app notifications for new requests, approvals, rejections, and returns.

---

## Project Structure

```text
.
├── Dockerfile                  # Multi-stage build (React static bundle + Express + SQLite)
├── .dockerignore               # Excludes node_modules, local DB, and artifacts from Docker context
├── Jenkinsfile                 # CI/CD: GitHub -> Docker Build -> Trivy Scan -> Docker Run -> Health Check
├── README.md
├── package.json                # Root helper scripts
├── client/                     # React + CSS frontend (Vite)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       ├── main.jsx
│       ├── styles/main.css
│       └── components/
└── server/                     # Node.js + Express + SQLite backend
    ├── package.json
    └── src/
        ├── index.js
        ├── db.js
        ├── middleware/auth.js
        └── routes/
            ├── auth.js
            ├── items.js
            ├── requests.js
            └── notifications.js
```

---

## Pre-Seeded Demo Accounts

When the app starts for the first time, it seeds **10 sample items** across all 5 categories, sample requests, and notifications. You can register a new user or sign in with:

| Name | Email | Password | Neighbourhood |
| :--- | :--- | :--- | :--- |
| Aarav Sharma | `aarav@neighbour.local` | `demo1234` | Block A - Greenwoods |
| Priya Nair | `priya@neighbour.local` | `demo1234` | Block B - Greenwoods |
| Rohan Kulkarni | `rohan@neighbour.local` | `demo1234` | Block C - Greenwoods |

---

## Option 1: Run Locally Without Docker (Development Mode)

### Prerequisites
- Node.js v18+ (tested on Node v24) and npm

### 1. Install Dependencies
```powershell
npm run install:all
```

### 2. Run Backend & Frontend
Open **Terminal 1** (Backend API on port `5000`):
```powershell
npm run dev:server
```

Open **Terminal 2** (React Vite dev server on port `5173`):
```powershell
npm run dev:client
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

### Production Build Locally (Single Server on Port 5000)
```powershell
npm run build
npm start
```
Then open `http://localhost:5000`.

---

## Option 2: Run with Docker Desktop on Windows

### Prerequisites
- [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) running

### 1. Build the Docker Image
```powershell
docker build -t smart-neighbourhood-sharing:latest .
```

### 2. Run Trivy Vulnerability Scan (Recommended Before Running)
If you have [Trivy](https://aquasecurity.github.io/trivy/) installed locally or via Docker:
```powershell
trivy image --severity HIGH,CRITICAL --ignore-unfixed smart-neighbourhood-sharing:latest
```
Or run Trivy via Docker without installing Trivy locally:
```powershell
docker run --rm -v //var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --severity HIGH,CRITICAL --ignore-unfixed smart-neighbourhood-sharing:latest
```

### 3. Start the Container
```powershell
docker run -d --name neighbourhood-sharing-app -p 5000:5000 -v neighbourhood_sqlite_data:/app/data smart-neighbourhood-sharing:latest
```

### 4. Verify Application & Health Endpoint
- App URL: `http://localhost:5000`
- Health Check:
```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/health
```
Expected response:
```json
{
  "status": "ok",
  "service": "smart-neighbourhood-item-sharing",
  "database": "connected",
  "uptimeSeconds": 12,
  "timestamp": "..."
}
```

### Stop & Remove Container
```powershell
docker rm -f neighbourhood-sharing-app
```

---

## Option 3: Jenkins CI/CD Pipeline Setup (`GitHub → Jenkins → Docker Build → Trivy → Docker Run`)

### Prerequisites on the Jenkins Host
1. **Jenkins** installed (on Windows directly, or inside Docker with Docker socket mounted).
2. **Docker CLI** accessible to the Jenkins agent.
3. **Trivy CLI** installed and available in `PATH` on the Jenkins agent.
4. **GitHub Repository** containing this project.

### Pipeline Stages in `Jenkinsfile`
1. **GitHub Checkout:** Pulls the latest source code from your GitHub branch.
2. **Docker Build:** Builds `smart-neighbourhood-sharing:<BUILD_NUMBER>` and tags `:latest`.
3. **Trivy Security Scan:** Scans the newly built Docker image for `HIGH` and `CRITICAL` CVEs **before deployment** and archives `trivy-report.txt` as a build artifact. Toggle `STRICT_TRIVY_GATE = true` in Jenkins build parameters to fail the pipeline automatically if vulnerabilities are detected.
4. **Docker Run (Deploy):** Replaces any previous `neighbourhood-sharing-app` container and starts the new container on port `5000` with persistent SQLite volume `neighbourhood_sqlite_data`.
5. **Health Check Verification:** Calls `http://localhost:5000/api/health` to confirm the service and SQLite database are healthy.

### Creating the Job in Jenkins
1. Open Jenkins Dashboard → **New Item** → Enter name `smart-neighbourhood-sharing` → Select **Pipeline** → **OK**.
2. Under **Pipeline**:
   - **Definition:** `Pipeline script from SCM`
   - **SCM:** `Git`
   - **Repository URL:** `<your-github-repo-url>`
   - **Branch Specifier:** `*/main`
   - **Script Path:** `Jenkinsfile`
3. (Optional) Enable **GitHub hook trigger for GITScm polling** under **Build Triggers** for automatic builds on `git push`.
4. Click **Save** and run **Build Now**.

---

## API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service & SQLite health check |
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login and obtain JWT token |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `GET` | `/api/items` | Search and filter items (`search`, `category`, `listingType`, `availability`) |
| `GET` | `/api/items/stats` | Dashboard summary statistics |
| `POST` | `/api/items` | Add a new item for Lend or Rent |
| `PATCH` | `/api/items/:id` | Update owned item |
| `DELETE` | `/api/items/:id` | Delete owned available item |
| `GET` | `/api/requests/mine` | Get incoming requests, outgoing requests, and history |
| `POST` | `/api/requests` | Submit a borrow request with start/return dates |
| `PATCH` | `/api/requests/:id/approve` | Owner approves a borrow request |
| `PATCH` | `/api/requests/:id/reject` | Owner rejects a borrow request |
| `PATCH` | `/api/requests/:id/cancel` | Borrower cancels a pending request |
| `PATCH` | `/api/requests/:id/return` | Mark an active loan as returned |
| `PATCH` | `/api/requests/:id/extend` | Owner updates return date |
| `GET` | `/api/notifications` | Fetch notifications & unread count |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read |
