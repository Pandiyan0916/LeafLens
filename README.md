# LeafLens

LeafLens is a React image-classification workbench backed by a local Python FastAPI service. The Python service performs image preprocessing and trained-model prediction; no cloud AI key is required.

## Run locally

1. Install dependencies: `npm install`
2. Start the Python FastAPI backend at `http://127.0.0.1:8000`.
3. Start the web app: `npm run dev`

The frontend checks `GET /health` and sends images to `POST /predict` using `VITE_PYTHON_API_URL`.
