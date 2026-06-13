# ✈️ AI Travel Planning Agent

An AI-powered travel recommendation system that suggests destinations tailored to a
user's budget, trip type, travel month, category, and interests — built per the
project documentation.

**Stack:** React + Tailwind CSS · Node.js / Express · MongoDB Atlas · Python · scikit-learn (Random Forest) · FastAPI

```
Frontend (React)  ──►  Backend (Node/Express)  ──►  ML Service (FastAPI + Random Forest)
                              │
                              └──►  MongoDB Atlas (travel history, favorites)
```

## Features

- **Smart recommendations** — a Random Forest model ranks 42 destinations by suitability
- **User inputs** — budget, trip type, travelers, days, month, category, interests, **local area** (Anywhere / Pakistan)
- **Local Pakistan mode** — filter to Pakistani destinations (Lahore, Karachi, Hunza, Skardu, Murree…)
- **Currency in PKR** — all costs shown in Pakistani Rupees (Rs)
- **Rich results** — suitability score, estimated cost, best months, attractions, and a plain-language *reason*
- **Budget breakdown** — per-day split across accommodation / food / activities / transport
- **Favorites** — save destinations (persisted in MongoDB)
- **Travel history** — every search is logged and browsable
- **Destination comparison** — compare up to 4 destinations side by side

---

## Project structure

```
Ai_Travelling/
├── ml-service/        Python FastAPI + Random Forest
│   ├── data/destinations.csv
│   ├── features.py        shared feature encoding (train + inference)
│   ├── train_model.py     trains and saves the model
│   ├── app.py             FastAPI app (/predict, /options, /health)
│   └── requirements.txt
├── backend/           Node/Express API
│   ├── server.js
│   ├── config/db.js       Mongo connection (in-memory fallback)
│   ├── models/store.js    history + favorites store
│   ├── routes/            recommend, history, favorites
│   └── services/mlClient.js
└── frontend/          React + Tailwind (Vite)
    └── src/
```

---

## Quick start (already set up on this machine)

A standalone Node runtime was downloaded to `.tooling/node` (no admin install
needed) and dependencies are installed. To run the full app:

```bash
./start-dev.sh        # starts backend :5050 + frontend :5173
```

Then open **http://localhost:5173**.

Prefer zero setup? Just double-click **`demo.html`** — a fully self-contained
version that runs entirely in the browser with no servers at all.

> Without the Python ML service running, the backend automatically falls back to
> a built-in **Node recommender** that mirrors the model's scoring — so the full
> React + Node stack works on its own. Start the Python Random-Forest service
> (below) anytime to switch to the real scikit-learn model.

---

## Prerequisites (only if setting up fresh elsewhere)

- **Node.js** 18+ and npm
- **Python** 3.10+ and pip — *optional*, only for the real Random-Forest service
- (Optional) a **MongoDB Atlas** connection string — without it the backend uses an
  in-memory store so everything still runs.

> On macOS you may need Xcode command-line tools for Python packages: `xcode-select --install`.

---

## Setup & run (3 terminals)

### 1) ML service (Python / FastAPI)

```bash
cd ml-service
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python train_model.py          # trains the Random Forest -> model/travel_model.joblib
uvicorn app:app --reload --port 8000
```

> You can start the service before training — it falls back to a transparent
> rule-based scorer until a model file exists.

### 2) Backend (Node / Express)

```bash
cd backend
cp .env.example .env           # optionally add your MONGODB_URI
npm install
npm run dev                    # http://localhost:5050
```

### 3) Frontend (React / Vite)

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

Open **http://localhost:5173** and plan a trip.

---

## API reference (backend)

| Method | Endpoint                         | Description                              |
|--------|----------------------------------|------------------------------------------|
| GET    | `/api/health`                    | Backend + ML service status              |
| GET    | `/api/options`                   | Valid categories / interests / trip types |
| POST   | `/api/recommend`                 | Ranked recommendations for a user profile |
| GET    | `/api/history`                   | Recent searches                          |
| DELETE | `/api/history`                   | Clear search history                     |
| GET    | `/api/favorites`                 | Saved destinations                       |
| POST   | `/api/favorites`                 | Save a destination                       |
| DELETE | `/api/favorites/:destinationId`  | Remove a favorite                        |

### Example: POST `/api/recommend`

```json
{
  "budget": 2500,
  "trip_type": "couple",
  "travelers": 2,
  "days": 7,
  "month": 6,
  "category": "beach",
  "interests": ["relaxation", "food", "diving"]
}
```

---

## How the ML works

`train_model.py` synthesizes realistic user-preference profiles for each destination
(with noise), encodes each `(user, destination)` pair into a feature vector
(`features.py`), and trains a `RandomForestClassifier` to predict the destination.
At inference, the model scores every destination for the incoming profile; the
predicted probabilities give both the ranking and the suitability score.

Feature signals include: budget fit, month fit, category/trip-type match, interest
overlap, destination popularity, and safety.
