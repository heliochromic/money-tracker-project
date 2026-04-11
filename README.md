# Money Tracker

A full-stack personal finance application for tracking income and expenses, viewing spending statistics, and chatting with an AI assistant about your finances.

## Tech Stack

| Layer    | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 18, TypeScript, Vite, React Router, TanStack Query, Zustand, Zod                     |
| Backend  | Python 3.12, FastAPI, SQLAlchemy (async), Pydantic Settings                                 |
| Database | PostgreSQL (asyncpg)                                                                        |
| AI       | OpenAI-compatible chat API (supports image uploads)                                         |
| Infra    | Docker Compose, uv (Python packaging)                                                       |

## Features

- **Authentication** — register, login, logout, and account deletion with HTTP-only cookie sessions.
- **Transactions** — full CRUD for income/expense records with filtering by type, category, and date range.
- **Statistics** — summary totals, category breakdowns, and time-series charts (day / month / year granularity).
- **AI Assistant** — chat endpoint that accepts text prompts and optional image uploads.
- **Health Check** — readiness probe at `/api/v1/health`.

## Project Structure

```
money-tracker-project/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── .env.example
│   └── app/
│       ├── main.py              # FastAPI application entry point
│       ├── api/routes/           # Route handlers (auth, transactions, stats, assistant, health)
│       ├── core/                 # Config, database, security, dependencies, error handling
│       ├── models/               # SQLAlchemy models & Pydantic schemas
│       ├── repositories/         # Data-access layer
│       ├── services/             # Business logic layer
│       └── tests/                # Pytest test suite
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── main.tsx
        ├── api/                  # HTTP client & endpoint modules
        ├── components/           # Shared UI components
        ├── features/             # Feature modules (auth, home, account)
        ├── hooks/                # Shared hooks
        ├── pages/                # Page-level components
        ├── store/                # Zustand session store
        └── styles/               # Global CSS & theme
```

## Prerequisites

- **Docker** & **Docker Compose** (for containerised setup)
- **Python ≥ 3.12** & [**uv**](https://docs.astral.sh/uv/) (for local backend development)
- **Node.js ≥ 22** & **npm** (for local frontend development)
- A **PostgreSQL** database (local, cloud-hosted, or via Docker)

## Getting Started

### 1. Configure environment variables

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and fill in the required values:

| Variable           | Description                                  | Example                                                        |
| ------------------ | -------------------------------------------- | -------------------------------------------------------------- |
| `DATABASE_URL`     | PostgreSQL connection string                 | `postgresql://postgres:secret@localhost:5432/postgres`          |
| `AUTH_SECRET_KEY`  | Secret used to sign session tokens           | *(any long random string)*                                     |
| `OPENAI_API_KEY`   | API key for the AI assistant (optional)      | `sk-...`                                                       |
| `OPENAI_BASE_URL`  | Base URL for the OpenAI-compatible API       | `https://api.openai.com/v1`                                    |
| `OPENAI_CHAT_MODEL`| Chat model identifier                        | `gpt-5.4-nano`                                                 |

### 2a. Run with Docker Compose (recommended)

```bash
docker compose up --build
```

This starts both services:

- **Backend** → [http://localhost:8000](http://localhost:8000) (API docs at `/docs`)
- **Frontend** → [http://localhost:5173](http://localhost:5173)

### 2b. Run locally (without Docker)

**Backend:**

```bash
cd backend
uv sync            # install dependencies
uv run uvicorn app.main:app --reload
```

The API will be available at [http://localhost:8000](http://localhost:8000).

**Frontend:**

```bash
cd frontend
npm install        # install dependencies
npm run dev
```

The UI will be available at [http://localhost:5173](http://localhost:5173).

## API Overview

All endpoints are prefixed with `/api/v1`. Interactive Swagger docs are served at `/docs`.

| Method   | Endpoint                     | Description                        | Auth |
| -------- | ---------------------------- | ---------------------------------- | ---- |
| `POST`   | `/auth/register`             | Create a new account               | No   |
| `POST`   | `/auth/login`                | Log in and receive session cookie  | No   |
| `POST`   | `/auth/logout`               | Clear session cookie               | No   |
| `GET`    | `/auth/me`                   | Get current user                   | Yes  |
| `DELETE` | `/auth/me`                   | Delete current account             | Yes  |
| `POST`   | `/transactions`              | Create a transaction               | Yes  |
| `GET`    | `/transactions`              | List transactions (with filters)   | Yes  |
| `GET`    | `/transactions/{id}`         | Get a single transaction           | Yes  |
| `PUT`    | `/transactions/{id}`         | Update a transaction               | Yes  |
| `DELETE` | `/transactions/{id}`         | Delete a transaction               | Yes  |
| `GET`    | `/stats/summary`             | Income / expense / balance totals  | Yes  |
| `GET`    | `/stats/by-category`         | Breakdown by category              | Yes  |
| `GET`    | `/stats/time-series`         | Time-series data                   | Yes  |
| `POST`   | `/assistant/chat`            | Chat with AI (text + image)        | Yes  |
| `GET`    | `/health`                    | Service health check               | No   |

## Running Tests

```bash
cd backend
uv sync --extra dev
uv run pytest
```

## License

This project is provided as-is for educational purposes.
