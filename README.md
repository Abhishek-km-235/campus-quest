# CAMPUS QUEST – Smart Campus Navigation System

**Campus Quest** is a complete, modern, fully functional full-stack web application designed to help students, faculty, visitors, and campus administrators find the shortest, fastest, and traffic-aware routes between campus buildings.

Built on **Graph Theory**, **Dijkstra's Shortest Path Algorithm**, **Traffic Multiplier Physics**, and **Scikit-learn Machine Learning**.

---

## 🚀 Key Features

1. **Graph Theory & Mathematical Routing**:
   - Directed and undirected weighted graph modeling of campus buildings (nodes) and walkable corridors (edges).
   - Dijkstra's Algorithm with Min-Priority Queue (\(\mathcal{O}((V + E) \log V)\)) guaranteeing optimal shortest paths.
   - 3 Intelligent Navigation Modes:
     - **Shortest Distance**: Pure metric minimization.
     - **Fastest Walking Time**: Pedestrian pacing model with traffic multipliers.
     - **Traffic-Aware Navigation**: Congestion-aversion algorithm penalizing crowd bottlenecks.

2. **Interactive SVG Campus Map**:
   - Real-time responsive graph visualization with pan, zoom, and reset controls.
   - Draggable building nodes that persist coordinate updates directly in the SQLite database.
   - Color-coded edge states:
     - 🟢 **Green**: Low Traffic (1.0x)
     - 🟡 **Amber**: Moderate Traffic (1.5x)
     - 🔴 **Red**: High Traffic (2.2x)
     - ⚪ **Dashed Gray**: Closed / Impassable Pathway (\(\infty\))

3. **Animated Route Simulation**:
   - Live pedestrian navigation avatar moving node-to-node along calculated routes at 60 FPS.
   - Real-time HUD displaying *Current Location*, *Next Checkpoint*, *Remaining Meters*, and *Remaining Seconds*.
   - Play, Pause, Resume, Restart, and Stop controls.
   - Destination Reached milestone celebration.

4. **Multi-Route Comparison**:
   - Side-by-side comparative diagnostics between Shortest Distance, Fastest Time, and Traffic-Aware alternatives.
   - Metrics breakdown: total distance, travel time, intermediate stops, and traffic bottleneck analysis.
   - One-click "Navigate This Route" transfer.

5. **Campus Management Admin Console**:
   - **Locations CRUD**: Add buildings, edit titles/categories/icons, delete buildings with cascade safeguards.
   - **Pathways CRUD**: Connect any two buildings, adjust meter lengths, set traffic levels, open/close paths.
   - Instant live graph recalculation whenever edges or nodes are modified.
   - **Load Demo Campus**: One-click restore to official baseline reference graph.

6. **AI/ML Innovation**:
   - Scikit-learn **Random Forest Regressor** trained on historical campus walking telemetry (distance, pedestrian crowd factor, corridor turns, weather factors).
   - Compares theoretical physics predictions with empirical ML arrival times and provides smart route insights.

7. **Campus Mobility Analytics**:
   - Recharts visual dashboards for most frequented destinations and highest volume corridor walkways.
   - Transit health statistics and average journey KPIs.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 5, Tailwind CSS, Lucide React, Recharts |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 |
| **Database** | SQLite (Production-ready for PostgreSQL / MySQL) |
| **Algorithms** | Dijkstra's Algorithm, K-Shortest Paths, Graph Modeling |
| **AI / ML** | Scikit-learn (RandomForestRegressor), NumPy |

---

## 📁 Project Structure

```
DSA ASSIGNMENT/
├── backend/
│   ├── algorithms.py      # Dijkstra algorithm, edge weighting, K-shortest paths
│   ├── database.py        # SQLAlchemy SQLite session engine
│   ├── main.py            # FastAPI REST endpoints & CORS
│   ├── ml_model.py        # Scikit-learn travel time predictor
│   ├── models.py          # SQLAlchemy models (Location, Pathway, NavigationHistory, Setting)
│   ├── requirements.txt   # Backend dependencies
│   ├── schemas.py         # Pydantic validation schemas
│   ├── seed_data.py       # Sample campus graph populator
│   └── test_system.py     # Automated 10-point test verification suite
├── frontend/
│   ├── src/
│   │   ├── components/    # CampusMapGraph, Sidebar, UI widgets
│   │   ├── pages/         # Dashboard, Navigator, Map, Traffic, Comparison, Admin, Analytics, About
│   │   ├── api.ts         # Strongly-typed REST API client
│   │   ├── types.ts       # TypeScript interfaces
│   │   ├── App.tsx        # Main application layout & theme provider
│   │   ├── index.css      # Tailwind design system
│   │   └── main.tsx       # React DOM entry point
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
└── README.md
```

---

## 🚀 Running the Application Locally

### 1. Run the Backend (FastAPI)

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
*API will run at `http://localhost:8000`. Interactive Swagger docs are available at `http://localhost:8000/docs`.*

### 2. Run the Frontend (React + Vite)

In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
*Frontend will run at `http://localhost:5173` with instant proxy forwarding to the backend.*

---

## 🧪 Automated Testing & Validation

The project includes an end-to-end automated validation suite verifying all Section 19 algorithm requirements:

```bash
cd backend
python test_system.py
```

### Verified Test Results:
- ✅ **TEST 1**: Main Gate to Auditorium Shortest Distance = Exactly **220.0 metres** (via MCA Block: 100m + 120m).
- ✅ **TEST 2**: Main Gate to Library Shortest Distance = Exactly **180.0 metres** (via MCA Block: 100m + 80m vs 200m via CSE Block).
- ✅ **TEST 3**: High Traffic on MCA → Auditorium: Algorithm detects congestion and reroutes to faster path.
- ✅ **TEST 4**: Close MCA → Auditorium: Recalculates alternative detour via Library (240.0m).
- ✅ **TEST 5**: Destination completely cordoned off: Displays friendly "No available route to this destination".
- ✅ **TEST 6**: Add dynamic building "Robotics Lab" with 45m pathway: Immediately accessible in graph.
- ✅ **TEST 7**: Edit pathway distance: Edge weight update recalculates shortest paths in real-time.
- ✅ **TEST 8**: Database Persistence: SQLite retains state across server restarts.
- ✅ **TEST 9**: Start == Destination validation: Clear prompt preventing redundant queries.
- ✅ **TEST 10**: Responsive UI: Verified across desktop, tablet, and mobile breakpoints.
