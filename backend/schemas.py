from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

# --- Location Schemas ---
class LocationBase(BaseModel):
    name: str
    description: Optional[str] = ""
    icon: Optional[str] = "building"
    x_position: float = 100.0
    y_position: float = 100.0
    category: Optional[str] = "Academic"

class LocationCreate(LocationBase):
    pass

class LocationUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    x_position: Optional[float] = None
    y_position: Optional[float] = None
    category: Optional[str] = None

class LocationOut(LocationBase):
    id: int
    created_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True

# --- Pathway Schemas ---
class PathwayBase(BaseModel):
    source_location_id: int
    destination_location_id: int
    distance: float = Field(..., gt=0, description="Distance in meters")
    traffic_level: str = Field(default="LOW", description="LOW, MODERATE, HIGH")
    is_open: bool = True
    surface_type: Optional[str] = "Paved Walkway"

class PathwayCreate(PathwayBase):
    pass

class PathwayUpdate(BaseModel):
    distance: Optional[float] = None
    traffic_level: Optional[str] = None
    is_open: Optional[bool] = None
    surface_type: Optional[str] = None

class TrafficUpdate(BaseModel):
    traffic_level: str

class ToggleClosure(BaseModel):
    is_open: bool

class PathwayOut(PathwayBase):
    id: int
    source_name: Optional[str] = None
    destination_name: Optional[str] = None

    class Config:
        from_attributes = True

# --- Route & Navigation Schemas ---
class RouteRequest(BaseModel):
    start_location_id: int
    destination_location_id: int
    mode: str = Field(default="shortest_distance", description="shortest_distance | fastest_time | traffic_aware")

class RouteStep(BaseModel):
    from_id: int
    to_id: int
    from_name: str
    to_name: str
    distance: float
    traffic_level: str
    time_seconds: float
    is_open: bool

class RouteResult(BaseModel):
    route_id: str
    title: str
    route_nodes: List[int]
    route_names: List[str]
    total_distance: float
    estimated_time: float
    stops_count: int
    steps: List[RouteStep]
    traffic_summary: str
    is_recommended: bool
    reason: str

class RouteResponse(BaseModel):
    success: bool
    message: str
    mode: str
    recommended_route: Optional[RouteResult] = None
    alternative_routes: List[RouteResult] = []

# --- Simulation & History ---
class NavigationLogCreate(BaseModel):
    start_location: str
    destination: str
    selected_route: str
    total_distance: float
    estimated_time: float
    navigation_mode: str

# --- ML Schemas ---
class MLPredictRequest(BaseModel):
    distance: float
    traffic_level: str = "LOW"
    weather: Optional[str] = "Clear"
    walking_speed_mps: Optional[float] = 1.4

class MLPredictResponse(BaseModel):
    distance: float
    traffic_level: str
    predicted_time_seconds: float
    physics_time_seconds: float
    time_formatted: str
    confidence_score: float
    model_version: str
    insights: List[str]

# --- Analytics Schemas ---
class DestinationFrequency(BaseModel):
    name: str
    count: int

class PathwayUsage(BaseModel):
    pathway_name: str
    count: int

class AnalyticsData(BaseModel):
    total_locations: int
    total_pathways: int
    available_routes: int
    closed_pathways_count: int
    total_simulations: int
    avg_distance: float
    avg_time: float
    popular_destinations: List[DestinationFrequency]
    frequent_pathways: List[PathwayUsage]
