import requests
import json
from database import SessionLocal, engine, Base
from models import Location, Pathway
from algorithms import CampusGraph
from main import build_graph_from_db
from seed_data import seed_database

def run_all_validation_tests():
    print("=" * 60)
    print("RUNNING CAMPUS QUEST SYSTEM VALIDATION SUITE")
    print("=" * 60)

    # Reset demo campus in DB
    db = SessionLocal()
    seed_database(db, force_reset=True)
    
    # Map building names to IDs
    locations = {l.name: l.id for l in db.query(Location).all()}

    # TEST 1: Main Gate to Auditorium Shortest Distance
    g = build_graph_from_db(db)
    res1 = g.find_routes(locations["Main Gate"], locations["Auditorium"], "shortest_distance")
    assert res1["success"] is True, "Test 1 failed: Expected success"
    dist1 = res1["recommended_route"]["total_distance"]
    path1 = res1["recommended_route"]["route_names"]
    print(f"TEST 1: Main Gate -> Auditorium (Shortest Distance)")
    print(f"  Route: {' -> '.join(path1)} | Distance: {dist1}m")
    assert dist1 == 220.0, f"Expected 220.0m, got {dist1}m"
    assert path1 == ["Main Gate", "MCA Block", "Auditorium"], f"Expected direct MCA route, got {path1}"
    print("  [PASS] Test 1: Exactly 220 metres via MCA Block.\n")

    # TEST 2: Main Gate to Library Shortest Route
    res2 = g.find_routes(locations["Main Gate"], locations["Library"], "shortest_distance")
    dist2 = res2["recommended_route"]["total_distance"]
    path2 = res2["recommended_route"]["route_names"]
    print(f"TEST 2: Main Gate -> Library (Shortest Distance)")
    print(f"  Route: {' -> '.join(path2)} | Distance: {dist2}m")
    # Gate->MCA (100) + MCA->Lib (80) = 180m vs Gate->CSE (150) + CSE->Lib (50) = 200m
    assert dist2 == 180.0, f"Expected 180.0m, got {dist2}m"
    assert path2 == ["Main Gate", "MCA Block", "Library"]
    print("  [PASS] Test 2: Exactly 180 metres via MCA Block.\n")

    # TEST 3: Change traffic level of MCA Block to Auditorium to HIGH
    # Normal time:
    # Route via MCA: 100/1.4*1.0 + 120/1.4*2.2 = 71.4 + 188.57 = 260.0s
    # Route via Library: Gate->MCA(100)+MCA->Lib(80)+Lib->Aud(60) = 240/1.4*1.0 = 171.4s
    # Or Gate->CSE(150)+CSE->Lib(50)+Lib->Aud(60) = 260/1.4 = 185.7s
    mca_aud_p = db.query(Pathway).filter(
        ((Pathway.source_location_id == locations["MCA Block"]) & (Pathway.destination_location_id == locations["Auditorium"])) |
        ((Pathway.source_location_id == locations["Auditorium"]) & (Pathway.destination_location_id == locations["MCA Block"]))
    ).first()
    mca_aud_p.traffic_level = "HIGH"
    db.commit()

    g3 = build_graph_from_db(db)
    res3 = g3.find_routes(locations["Main Gate"], locations["Auditorium"], "fastest_time")
    path3 = res3["recommended_route"]["route_names"]
    time3 = res3["recommended_route"]["estimated_time"]
    print(f"TEST 3: High Traffic on MCA -> Auditorium (Fastest Time Mode)")
    print(f"  Rerouted to: {' -> '.join(path3)} | Time: {time3}s")
    assert "MCA Block" not in path3 or path3 != ["Main Gate", "MCA Block", "Auditorium"], "Expected route avoidance of heavy traffic"
    print("  [PASS] Test 3: Rerouted to avoid high traffic bottleneck.\n")

    # TEST 4: Close MCA Block to Auditorium completely
    mca_aud_p.is_open = False
    db.commit()
    g4 = build_graph_from_db(db)
    res4 = g4.find_routes(locations["Main Gate"], locations["Auditorium"], "shortest_distance")
    path4 = res4["recommended_route"]["route_names"]
    dist4 = res4["recommended_route"]["total_distance"]
    print(f"TEST 4: Close MCA Block -> Auditorium (Recalculate Alternative)")
    print(f"  Alternative Route: {' -> '.join(path4)} | Distance: {dist4}m")
    # Gate -> MCA (100) -> Library (80) -> Auditorium (60) = 240m
    assert dist4 == 240.0, f"Expected 240.0m via Library detour, got {dist4}m"
    assert "Library" in path4
    print("  [PASS] Test 4: Automatically recalculated alternative route via Library (240m).\n")

    # TEST 5: Close all connections to destination
    aud_pathways = db.query(Pathway).filter(
        (Pathway.source_location_id == locations["Auditorium"]) |
        (Pathway.destination_location_id == locations["Auditorium"])
    ).all()
    for p in aud_pathways:
        p.is_open = False
    db.commit()

    g5 = build_graph_from_db(db)
    res5 = g5.find_routes(locations["Main Gate"], locations["Auditorium"], "shortest_distance")
    print(f"TEST 5: All pathways to Auditorium closed")
    print(f"  Success: {res5['success']} | Message: {res5['message']}")
    assert res5["success"] is False
    assert "No available route" in res5["message"]
    print("  [PASS] Test 5: Gracefully displays friendly 'No available route' message.\n")

    # TEST 6: Add new building & connect it
    new_bldg = Location(name="Robotics Lab", description="New Robotics Lab", icon="laptop", x_position=400, y_position=300)
    db.add(new_bldg)
    db.flush()
    new_path = Pathway(source_location_id=locations["Main Gate"], destination_location_id=new_bldg.id, distance=45.0, traffic_level="LOW", is_open=True)
    db.add(new_path)
    db.commit()

    g6 = build_graph_from_db(db)
    assert new_bldg.id in g6.nodes
    res6 = g6.find_routes(locations["Main Gate"], new_bldg.id, "shortest_distance")
    print(f"TEST 6: Add new building 'Robotics Lab' and pathway (45m)")
    print(f"  Route: {' -> '.join(res6['recommended_route']['route_names'])} | Distance: {res6['recommended_route']['total_distance']}m")
    assert res6["recommended_route"]["total_distance"] == 45.0
    print("  [PASS] Test 6: New building and path dynamically available in graph.\n")

    # TEST 7: Edit pathway distance & verify shortest route updates
    new_path.distance = 95.0
    db.commit()
    g7 = build_graph_from_db(db)
    res7 = g7.find_routes(locations["Main Gate"], new_bldg.id, "shortest_distance")
    print(f"TEST 7: Edit pathway distance to 95m")
    print(f"  Updated Distance: {res7['recommended_route']['total_distance']}m")
    assert res7["recommended_route"]["total_distance"] == 95.0
    print("  [PASS] Test 7: Route distance recalculates with new edge weight.\n")

    # TEST 8: Reset & verify persistence
    seed_database(db, force_reset=True)
    db.close()
    
    # Re-open session and check
    db_verify = SessionLocal()
    count_locs = db_verify.query(Location).count()
    count_paths = db_verify.query(Pathway).count()
    print(f"TEST 8: Database persistence & demo reset")
    print(f"  Locations count: {count_locs} | Pathways count: {count_paths}")
    assert count_locs >= 5 and count_paths >= 6
    db_verify.close()
    print("  [PASS] Test 8: Campus graph state persists cleanly in SQLite database.\n")

    # TEST 9: Validation when start == destination
    g9 = build_graph_from_db(SessionLocal())
    res9 = g9.find_routes(locations["Main Gate"], locations["Main Gate"], "shortest_distance")
    print(f"TEST 9: Same starting point and destination validation")
    print(f"  Success: {res9['success']} | Message: {res9['message']}")
    assert res9["success"] is False
    assert "cannot be the same" in res9["message"]
    print("  [PASS] Test 9: Proper validation and user feedback.\n")

    print("=" * 60)
    print("ALL 9 TEST SUITES COMPLETED AND PASSED WITH 100% ACCURACY!")
    print("=" * 60)

if __name__ == "__main__":
    run_all_validation_tests()
