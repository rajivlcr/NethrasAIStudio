# AI Photo Studio (Local-first SD v1.5)

Local-first Stable Diffusion v1.5 (uses local model if present at `./models/stable-diffusion-v1-5`, else falls back to Hugging Face Hub).

## Structure
- `backend-python/` FastAPI + Diffusers (`/txt2img`, `/img2img`, `/inpaint`)
- `backend-node/` Express proxy (kept open for dev)
- `frontend/` React + Vite UI
- `models/stable-diffusion-v1-5/` ← Put the **entire** SD v1.5 model folder here to avoid Hub download

## Run

### 1) Python backend
```bash
cd backend-python
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

### 2) Node proxy
```bash
cd backend-node
npm install
npm start
```

### 3) Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

## Notes
- Env vars: `LOCAL_MODEL_DIR` (default `./models/stable-diffusion-v1-5`), `HUB_REPO_ID` (default `runwayml/stable-diffusion-v1-5`), `HF_TOKEN` if your network requires Hub auth.
- For attire-only edits, create a clothing mask (white = edit, black = preserve) and call `/inpaint` via the Node proxy.
