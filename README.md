# Ethara AI Team Task Manager

A high-fidelity, monorepo-structured **AI Team Task Manager** built to handle complex collaborative workspaces. Engineered with a React (Vite + TypeScript) frontend and a Node.js (Express + TypeScript) backend, utilizing PostgreSQL and Prisma ORM for type-safe database access, Zod schema validation, JWT auth, and role-based access controls (RBAC).

---

## 🏗️ High-Level System Architecture

```mermaid
graph TD
    subgraph Frontend [React Single Page Application]
        UI[Tailwind & Lucide UI Components] --> TC[Toast Notification Context]
        UI --> AC[Authentication Session Context]
        UI --> TQ[TanStack Query Data Cache]
    end

    subgraph Backend [Express API Server]
        R[Router Gateways] --> AM[Auth & Role Middlewares]
        AM --> EV[Zod Input Validation Middleware]
        EV --> C[Controllers Interface]
        C --> S[Services Layer]
        S --> P[Prisma Client ORM]
    end

    subgraph Database [Relational Data Store]
        P --> DB[(PostgreSQL Database)]
    end

    TQ -- HTTP/REST Requests --> R
```

### Technology Highlights
* **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, TanStack Query (React Query), Axios, Lucide Icons.
* **Backend**: Node.js, Express, TypeScript, Prisma ORM, JSON Web Tokens (JWT), bcryptjs, Zod.
* **Database**: PostgreSQL (Production) / SQLite (Local-development option).

---

## 📡 API Reference Blueprint

### 🔐 Authentication Module (`/api/v1/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Register a new user (`ADMIN` or `MEMBER` role). |
| `POST` | `/login` | Public | Authenticate credentials and return signed JWT. |
| `GET` | `/me` | Protected | Fetch current logged-in user profile metadata. |

### 📂 Projects & Teams Module (`/api/v1/projects`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Protected | List projects (`ADMIN` sees all, `MEMBER` only joined). |
| `POST` | `/` | `ADMIN` only | Create a new project workspace. |
| `GET` | `/:id` | Protected | Retrieve full project workspace and member roster. |
| `PUT` | `/:id` | `ADMIN` only | Modify project details (name, description). |
| `DELETE` | `/:id` | `ADMIN` only | Irreversibly delete project and all associated tasks. |
| `POST` | `/:id/members` | `ADMIN` only | Invite user to project workspace roster by email. |
| `DELETE` | `/:id/members/:userId` | `ADMIN` only | Evict user from project membership roster. |

### 📋 Tasks Module (`/api/v1/tasks`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Protected | Fetch filtered tasks (by project, status, priority). |
| `POST` | `/` | Protected* | Create task inside project (MEMBERs can assign inside project). |
| `PUT` | `/:id` | Protected* | Update task details (ADMIN all, MEMBER assigned/project tasks). |
| `PATCH` | `/:id/status` | Protected* | Transition task status column (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`). |
| `DELETE` | `/:id` | `ADMIN` only | Delete task from system. |

### 📊 Analytics & Dashboard Module (`/api/v1/dashboard`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Protected | Retrieve dashboard counters, workloads, and overdue tasks. |

---

## 🛠️ Installation & Setup Blueprint

### 1. Prerequisites
* Node.js (v18.x or later)
* PostgreSQL database instance (or use local SQLite fallback)

### 2. Local Environment Configuration
Clone the repository, then copy env examples to start setting up:

```bash
# In the backend directory:
cp .env.example .env
```

Define the configuration variables inside `backend/.env`:
```env
PORT=5000
DATABASE_URL="postgresql://postgres:password@localhost:5432/etharadb?schema=public"
JWT_SECRET="your-super-secret-security-hash-key"
FRONTEND_URL="http://localhost:5173"
```

### 3. Dependency Assembly & Initial Database Migration
From the monorepo root:

```bash
# Assemble all package dependencies
npm run install:all

# Run Prisma schema migrations to setup PostgreSQL tables
npm run prisma:migrate --prefix backend
```

### 4. Running the Development Servers
Launch both backend and frontend applications concurrently from the root directory:

```bash
npm run dev
```
The React frontend client will boot up at `http://localhost:5173`, and the Express API server will listen on `http://localhost:5000`.

---

## ☁️ Railway Cloud Deployment Preparation

This application is fully production-hardened and Railway-ready. 

### 1. Railway CLI Deployment
If you have the Railway CLI installed, run:
```bash
railway run npm run build:prod
```

### 2. Manual Git Integration
1. Connect your GitHub repository to a new project in the [Railway Console](https://railway.app).
2. Attach a **PostgreSQL database service** plugin within Railway.
3. Configure the following **Environment Variables** in your service variables dashboard:
   * `DATABASE_URL` (Reference the Railway Postgres variable: `${{Postgres.DATABASE_URL}}`)
   * `JWT_SECRET` (Define a strong static secret hash)
   * `NODE_ENV` = `production`
   * `FRONTEND_URL` = Your production URL (e.g. Vercel client deployment)
4. Railway will automatically pick up `railway.json` under the monorepo root, running database migrations and launching the application.
