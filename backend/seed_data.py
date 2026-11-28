from sqlalchemy.orm import Session
from models import Location, Pathway, Setting
from database import SessionLocal, engine, Base
import json

def seed_database(db: Session, force_reset: bool = False):
    """
    Populates ONLY the places explicitly specified in the project question:
    1. Main Gate
    2. MCA Block
    3. CSE Block
    4. Library
    5. Auditorium

    And the exact 6 pathways:
    - Main Gate – MCA Block: 100 m
    - Main Gate – CSE Block: 150 m
    - MCA Block – Library: 80 m
    - CSE Block – Library: 50 m
    - MCA Block – Auditorium: 120 m
    - Library – Auditorium: 60 m
    """
    if force_reset:
        db.query(Pathway).delete()
        db.query(Location).delete()
        db.commit()
    else:
        # If locations already exist, verify count; if it had older extra locations, reset to exact 5
        loc_count = db.query(Location).count()
        if loc_count == 5:
            return
        elif loc_count > 0:
            db.query(Pathway).delete()
            db.query(Location).delete()
            db.commit()

    # 1. Exactly 5 Locations (carefully balanced to fit comfortably inside any screen container)
    sample_locations = [
        {
            "name": "Main Gate",
            "description": "Primary campus entrance and transit drop-off point.",
            "icon": "door-open",
            "x_position": 120.0,
            "y_position": 240.0,
            "category": "Entrance"
        },
        {
            "name": "MCA Block",
            "description": "Department of Computer Applications and postgraduate labs.",
            "icon": "graduation-cap",
            "x_position": 300.0,
            "y_position": 130.0,
            "category": "Academic"
        },
        {
            "name": "CSE Block",
            "description": "Computer Science & Engineering block and faculty rooms.",
            "icon": "laptop",
            "x_position": 300.0,
            "y_position": 350.0,
            "category": "Academic"
        },
        {
            "name": "Library",
            "description": "Central Campus Library, study spaces & e-resource center.",
            "icon": "book-open",
            "x_position": 480.0,
            "y_position": 240.0,
            "category": "Resource"
        },
        {
            "name": "Auditorium",
            "description": "Main Convention Hall for university events and symposiums.",
            "icon": "mic",
            "x_position": 660.0,
            "y_position": 130.0,
            "category": "Cultural"
        }
    ]

    location_objs = {}
    for loc_data in sample_locations:
        loc = Location(**loc_data)
        db.add(loc)
        db.flush()
        location_objs[loc.name] = loc

    # 2. Exactly 6 Pathways
    sample_pathways = [
        ("Main Gate", "MCA Block", 100.0, "LOW", True),
        ("Main Gate", "CSE Block", 150.0, "LOW", True),
        ("MCA Block", "Library", 80.0, "LOW", True),
        ("CSE Block", "Library", 50.0, "LOW", True),
        ("MCA Block", "Auditorium", 120.0, "LOW", True),
        ("Library", "Auditorium", 60.0, "LOW", True),
    ]

    for src_name, dst_name, dist, traffic, is_open in sample_pathways:
        if src_name in location_objs and dst_name in location_objs:
            pathway = Pathway(
                source_location_id=location_objs[src_name].id,
                destination_location_id=location_objs[dst_name].id,
                distance=dist,
                traffic_level=traffic,
                is_open=is_open,
                surface_type="Paved Walkway"
            )
            db.add(pathway)

    # 3. Settings
    initial_settings = [
        ("college_name", "Apex Institute of Technology"),
        ("app_name", "Campus Quest"),
        ("default_walking_speed", "1.4"),
        ("traffic_multipliers", json.dumps({"LOW": 1.0, "MODERATE": 1.5, "HIGH": 2.2}))
    ]
    for key, val in initial_settings:
        existing = db.query(Setting).filter_by(setting_name=key).first()
        if not existing:
            db.add(Setting(setting_name=key, setting_value=val))

    db.commit()
    print("Database successfully seeded with exact 5 locations and 6 pathways.")

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db, force_reset=True)
    db.close()
