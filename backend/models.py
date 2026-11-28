import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base

class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(String(255), default="")
    icon = Column(String(50), default="building")  # Lucide icon identifier
    x_position = Column(Float, default=100.0)
    y_position = Column(Float, default=100.0)
    category = Column(String(50), default="Academic")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    outgoing_pathways = relationship("Pathway", foreign_keys="Pathway.source_location_id", cascade="all, delete-orphan", back_populates="source_location")
    incoming_pathways = relationship("Pathway", foreign_keys="Pathway.destination_location_id", cascade="all, delete-orphan", back_populates="destination_location")

class Pathway(Base):
    __tablename__ = "pathways"

    id = Column(Integer, primary_key=True, index=True)
    source_location_id = Column(Integer, ForeignKey("locations.id", ondelete="CASCADE"), nullable=False)
    destination_location_id = Column(Integer, ForeignKey("locations.id", ondelete="CASCADE"), nullable=False)
    distance = Column(Float, nullable=False)  # in meters
    traffic_level = Column(String(20), default="LOW")  # LOW, MODERATE, HIGH
    is_open = Column(Boolean, default=True)
    surface_type = Column(String(50), default="Paved Walkway")

    source_location = relationship("Location", foreign_keys=[source_location_id], back_populates="outgoing_pathways")
    destination_location = relationship("Location", foreign_keys=[destination_location_id], back_populates="incoming_pathways")

class NavigationHistory(Base):
    __tablename__ = "navigation_history"

    id = Column(Integer, primary_key=True, index=True)
    start_location = Column(String(100), nullable=False)
    destination = Column(String(100), nullable=False)
    selected_route = Column(Text, nullable=False)  # JSON representation of route nodes
    total_distance = Column(Float, nullable=False)
    estimated_time = Column(Float, nullable=False)  # in seconds
    navigation_mode = Column(String(50), nullable=False)  # shortest_distance, fastest_time, traffic_aware
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Setting(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    setting_name = Column(String(100), unique=True, index=True, nullable=False)
    setting_value = Column(Text, nullable=False)
