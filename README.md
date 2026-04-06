```bash
cp backend/.env.example backend/.env
cd backend && uv sync
cd frontend && npm install
docker compose up --build
```

```bash
cd backend && uv run uvicorn app.main:app --reload
```

```bash
cd frontend && npm run dev
```
