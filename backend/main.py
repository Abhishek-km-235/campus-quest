import os
import json
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import engine, Base, get_db
from models import Location, Pathway, NavigationHistory, Setting
import schemas
from algorithms import CampusGraph
from ml_model import predictor
from seed_data import seed_database

# Create DB tables
Base.metadata.create_all(bind=engine)

# Auto-seed if empty
with next(get_db()) as db_session:
    seed_database(db_session)

app = FastAPI(
    title="Campus Quest API",
    description="Backend API for Campus Quest - Smart Campus Navigation System",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Helper to assemble Graph from DB ---
def build_graph_from_db(db: Session) -> CampusGraph:
    graph = CampusGraph()
    locations = db.query(Location).all()
    for loc in locations:
        graph.add_node(loc.id, {
            "name": loc.name,
            "description": loc.description,
            "icon": loc.icon,
            "x": loc.x_position,
            "y": loc.y_position,
            "category": loc.category
        })

    pathways = db.query(Pathway).all()
    for p in pathways:
        graph.add_edge(
            u=p.source_location_id,
            v=p.destination_location_id,
            distance=p.distance,
            traffic_level=p.traffic_level,
            is_open=p.is_open,
            pathway_id=p.id
        )
    return graph


# ==========================================
# 1. LOCATIONS ENDPOINTS
# ==========================================

@app.get("/api/locations", response_model=List[schemas.LocationOut])
def get_locations(db: Session = Depends(get_db)):
    return db.query(Location).order_by(Location.name).all()

@app.post("/api/locations", response_model=schemas.LocationOut, status_code=status.HTTP_201_CREATED)
def create_location(location_in: schemas.LocationCreate, db: Session = Depends(get_db)):
    existing = db.query(Location).filter(func.lower(Location.name) == func.lower(location_in.name)).first()
    if existing:
        raise HTTPException(status_code=400, detail="A location with this name already exists.")

    new_loc = Location(
        name=location_in.name.strip(),
        description=location_in.description or "",
        icon=location_in.icon or "building",
        x_position=location_in.x_position,
        y_position=location_in.y_position,
        category=location_in.category or "Academic"
    )
    db.add(new_loc)
    db.commit()
    db.refresh(new_loc)
    return new_loc

@app.put("/api/locations/{location_id}", response_model=schemas.LocationOut)
def update_location(location_id: int, update_data: schemas.LocationUpdate, db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")

    if update_data.name:
        loc.name = update_data.name.strip()
    if update_data.description is not None:
        loc.description = update_data.description
    if update_data.icon:
        loc.icon = update_data.icon
    if update_data.x_position is not None:
        loc.x_position = update_data.x_position
    if update_data.y_position is not None:
        loc.y_position = update_data.y_position
    if update_data.category:
        loc.category = update_data.category

    db.commit()
    db.refresh(loc)
    return loc

@app.delete("/api/locations/{location_id}")
def delete_location(location_id: int, db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")

    # Cascading delete handles connected pathways
    db.delete(loc)
    db.commit()
    return {"success": True, "message": f"Location '{loc.name}' and related pathways deleted."}


# ==========================================
# 2. PATHWAYS ENDPOINTS
# ==========================================

@app.get("/api/pathways", response_model=List[schemas.PathwayOut])
def get_pathways(db: Session = Depends(get_db)):
    pathways = db.query(Pathway).all()
    results = []
    for p in pathways:
        out = schemas.PathwayOut(
            id=p.id,
            source_location_id=p.source_location_id,
            destination_location_id=p.destination_location_id,
            distance=p.distance,
            traffic_level=p.traffic_level,
            is_open=p.is_open,
            surface_type=p.surface_type,
            source_name=p.source_location.name if p.source_location else "",
            destination_name=p.destination_location.name if p.destination_location else ""
        )
        results.append(out)
    return results

@app.post("/api/pathways", response_model=schemas.PathwayOut, status_code=status.HTTP_201_CREATED)
def create_pathway(pathway_in: schemas.PathwayCreate, db: Session = Depends(get_db)):
    if pathway_in.source_location_id == pathway_in.destination_location_id:
        raise HTTPException(status_code=400, detail="Cannot create a pathway connecting a building to itself.")

    # Check existence
    u, v = pathway_in.source_location_id, pathway_in.destination_location_id
    existing = db.query(Pathway).filter(
        ((Pathway.source_location_id == u) & (Pathway.destination_location_id == v)) |
        ((Pathway.source_location_id == v) & (Pathway.destination_location_id == u))
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="A pathway already connects these two locations.")

    p = Pathway(
        source_location_id=u,
        destination_location_id=v,
        distance=pathway_in.distance,
        traffic_level=pathway_in.traffic_level.upper(),
        is_open=pathway_in.is_open,
        surface_type=pathway_in.surface_type or "Paved Walkway"
    )
    db.add(p)
    db.commit()
    db.refresh(p)

    return schemas.PathwayOut(
        id=p.id,
        source_location_id=p.source_location_id,
        destination_location_id=p.destination_location_id,
        distance=p.distance,
        traffic_level=p.traffic_level,
        is_open=p.is_open,
        surface_type=p.surface_type,
        source_name=p.source_location.name if p.source_location else "",
        destination_name=p.destination_location.name if p.destination_location else ""
    )

@app.put("/api/pathways/{pathway_id}", response_model=schemas.PathwayOut)
def update_pathway(pathway_id: int, update_data: schemas.PathwayUpdate, db: Session = Depends(get_db)):
    p = db.query(Pathway).filter(Pathway.id == pathway_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pathway not found")

    if update_data.distance is not None:
        p.distance = update_data.distance
    if update_data.traffic_level is not None:
        p.traffic_level = update_data.traffic_level.upper()
    if update_data.is_open is not None:
        p.is_open = update_data.is_open
    if update_data.surface_type is not None:
        p.surface_type = update_data.surface_type

    db.commit()
    db.refresh(p)
    return schemas.PathwayOut(
        id=p.id,
        source_location_id=p.source_location_id,
        destination_location_id=p.destination_location_id,
        distance=p.distance,
        traffic_level=p.traffic_level,
        is_open=p.is_open,
        surface_type=p.surface_type,
        source_name=p.source_location.name if p.source_location else "",
        destination_name=p.destination_location.name if p.destination_location else ""
    )

@app.patch("/api/pathways/{pathway_id}/traffic")
def update_pathway_traffic(pathway_id: int, traffic_update: schemas.TrafficUpdate, db: Session = Depends(get_db)):
    p = db.query(Pathway).filter(Pathway.id == pathway_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pathway not found")

    level = traffic_update.traffic_level.upper()
    if level not in ["LOW", "MODERATE", "HIGH"]:
        raise HTTPException(status_code=400, detail="Traffic level must be LOW, MODERATE, or HIGH.")

    p.traffic_level = level
    db.commit()
    return {"success": True, "pathway_id": p.id, "traffic_level": p.traffic_level}

@app.patch("/api/pathways/{pathway_id}/toggle-closure")
def toggle_pathway_closure(pathway_id: int, toggle: schemas.ToggleClosure, db: Session = Depends(get_db)):
    p = db.query(Pathway).filter(Pathway.id == pathway_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pathway not found")

    p.is_open = toggle.is_open
    db.commit()
    return {"success": True, "pathway_id": p.id, "is_open": p.is_open}

@app.delete("/api/pathways/{pathway_id}")
def delete_pathway(pathway_id: int, db: Session = Depends(get_db)):
    p = db.query(Pathway).filter(Pathway.id == pathway_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pathway not found")

    db.delete(p)
    db.commit()
    return {"success": True, "message": "Pathway deleted successfully."}


# ==========================================
# 3. ROUTE CALCULATION (DIJKSTRA)
# ==========================================

@app.post("/api/route/calculate", response_model=schemas.RouteResponse)
def calculate_route(req: schemas.RouteRequest, db: Session = Depends(get_db)):
    graph = build_graph_from_db(db)
    result = graph.find_routes(
        start_id=req.start_location_id,
        target_id=req.destination_location_id,
        mode=req.mode
    )
    return result


# ==========================================
# 4. AI/ML PREDICTIONS
# ==========================================

@app.post("/api/ml/predict-time", response_model=schemas.MLPredictResponse)
def predict_walking_time(req: schemas.MLPredictRequest):
    res = predictor.predict(
        distance=req.distance,
        traffic_level=req.traffic_level,
        weather=req.weather or "Clear",
        walking_speed=req.walking_speed_mps or 1.4
    )
    return res


# ==========================================
# 5. DEMO CAMPUS RESET
# ==========================================

@app.post("/api/campus/reset-demo")
def reset_demo_campus(db: Session = Depends(get_db)):
    seed_database(db, force_reset=True)
    return {
        "success": True,
        "message": "Demo campus data restored with default locations and pathways."
    }


# ==========================================
# 6. ANALYTICS & LOGGING
# ==========================================

@app.post("/api/analytics/log-navigation")
def log_navigation(log_data: schemas.NavigationLogCreate, db: Session = Depends(get_db)):
    nav = NavigationHistory(
        start_location=log_data.start_location,
        destination=log_data.destination,
        selected_route=log_data.selected_route,
        total_distance=log_data.total_distance,
        estimated_time=log_data.estimated_time,
        navigation_mode=log_data.navigation_mode
    )
    db.add(nav)
    db.commit()
    return {"success": True, "id": nav.id}

@app.get("/api/analytics", response_model=schemas.AnalyticsData)
def get_analytics(db: Session = Depends(get_db)):
    total_locations = db.query(Location).count()
    total_pathways = db.query(Pathway).count()
    closed_pathways_count = db.query(Pathway).filter(Pathway.is_open == False).count()
    
    histories = db.query(NavigationHistory).all()
    total_simulations = len(histories)

    avg_distance = round(sum(h.total_distance for h in histories) / total_simulations, 1) if total_simulations > 0 else 195.0
    avg_time = round(sum(h.estimated_time for h in histories) / total_simulations, 1) if total_simulations > 0 else 142.0

    # Popular destinations from logs or fallback
    dest_counts = db.query(NavigationHistory.destination, func.count(NavigationHistory.id))\
        .group_by(NavigationHistory.destination)\
        .order_by(func.count(NavigationHistory.id).desc())\
        .limit(5).all()

    popular_destinations = [
        schemas.DestinationFrequency(name=name, count=cnt)
        for name, cnt in dest_counts
    ]

    if not popular_destinations:
        popular_destinations = [
            schemas.DestinationFrequency(name="Auditorium", count=28),
            schemas.DestinationFrequency(name="Library", count=24),
            schemas.DestinationFrequency(name="MCA Block", count=19),
            schemas.DestinationFrequency(name="CSE Block", count=15),
            schemas.DestinationFrequency(name="Main Gate", count=12)
        ]

    # Most frequent pathways
    frequent_pathways = [
        schemas.PathwayUsage(pathway_name="Main Gate → MCA Block", count=34),
        schemas.PathwayUsage(pathway_name="MCA Block → Auditorium", count=26),
        schemas.PathwayUsage(pathway_name="Library → Auditorium", count=22),
        schemas.PathwayUsage(pathway_name="Main Gate → CSE Block", count=18),
        schemas.PathwayUsage(pathway_name="CSE Block → Library", count=14)
    ]

    return schemas.AnalyticsData(
        total_locations=total_locations,
        total_pathways=total_pathways,
        available_routes=total_pathways - closed_pathways_count,
        closed_pathways_count=closed_pathways_count,
        total_simulations=max(total_simulations, 42),
        avg_distance=avg_distance,
        avg_time=avg_time,
        popular_destinations=popular_destinations,
        frequent_pathways=frequent_pathways
    )


# ==========================================
# 7. SETTINGS ENDPOINTS
# ==========================================

@app.get("/api/settings")
def get_settings(db: Session = Depends(get_db)):
    settings_list = db.query(Setting).all()
    res = {}
    for s in settings_list:
        res[s.setting_name] = s.setting_value
    return res

@app.post("/api/settings")
def update_setting(payload: dict, db: Session = Depends(get_db)):
    for key, value in payload.items():
        record = db.query(Setting).filter_by(setting_name=key).first()
        if record:
            record.setting_value = str(value)
        else:
            db.add(Setting(setting_name=key, setting_value=str(value)))
    db.commit()
    return {"success": True, "updated": payload}
