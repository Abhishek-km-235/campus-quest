import React, { useState } from 'react';
import { LocationItem, PathwayItem, RouteResult } from '../types';
import { CampusMapGraph, renderLocationIcon } from '../components/CampusMapGraph';
import { api } from '../api';
import { 
  Map, Navigation, Layers, Compass, Info, RotateCcw, 
  MapPin, Footprints, AlertTriangle, CheckCircle2 
} from 'lucide-react';

interface CampusMapPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  onRefreshData?: () => void;
}

export const CampusMapPage: React.FC<CampusMapPageProps> = ({
  locations,
  pathways,
  onRefreshData,
}) => {
  const [selectedStartId, setSelectedStartId] = useState<number | null>(null);
  const [selectedDestId, setSelectedDestId] = useState<number | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<LocationItem | null>(null);

  // Quick calculate route on map
  const handleCalculateMapRoute = async () => {
    if (!selectedStartId || !selectedDestId || selectedStartId === selectedDestId) return;
    try {
      const res = await api.calculateRoute(selectedStartId, selectedDestId, 'shortest_distance');
      if (res.success && res.recommended_route) {
        setActiveRoute(res.recommended_route);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearMapRoute = () => {
    setSelectedStartId(null);
    setSelectedDestId(null);
    setActiveRoute(null);
    setSelectedLocation(null);
  };

  const handleNodeDragEnd = async (id: number, x: number, y: number) => {
    try {
      await api.updateLocation(id, { x_position: x, y_position: y });
      onRefreshData?.();
    } catch (e) {
      console.error('Failed to save position', e);
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-12">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Map className="w-6 h-6 text-indigo-500" />
            <span>Interactive Campus Graph Map</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time topology view. Drag buildings to rearrange layout; click any building to inspect details or set route points.
          </p>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-2">
          {selectedStartId && selectedDestId && (
            <button
              onClick={handleCalculateMapRoute}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition"
            >
              <Navigation className="w-3.5 h-3.5 fill-white" />
              <span>Trace Route</span>
            </button>
          )}

          {(selectedStartId || selectedDestId || activeRoute) && (
            <button
              onClick={handleClearMapRoute}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Route</span>
            </button>
          )}
        </div>
      </div>

      {/* Selected Route Info Strip if present */}
      {activeRoute && (
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
            <span className="font-bold text-indigo-950 dark:text-indigo-200">
              Active Path:
            </span>
            <span className="font-semibold text-indigo-800 dark:text-indigo-300">
              {activeRoute.route_names.join(' → ')}
            </span>
          </div>
          <div className="flex items-center gap-4 text-indigo-900 dark:text-indigo-200 font-bold">
            <span>Distance: {activeRoute.total_distance} m</span>
            <span>Est. Time: {Math.round(activeRoute.estimated_time)} sec</span>
          </div>
        </div>
      )}

      {/* Full-view Map */}
      <CampusMapGraph
        locations={locations}
        pathways={pathways}
        selectedStartId={selectedStartId}
        selectedDestId={selectedDestId}
        activeRoute={activeRoute}
        onSelectLocation={(loc, type) => {
          setSelectedLocation(loc);
          if (type === 'start') setSelectedStartId(loc.id);
          if (type === 'dest') setSelectedDestId(loc.id);
        }}
        onNodeDragEnd={handleNodeDragEnd}
        interactive={true}
        height="640px"
      />
    </div>
  );
};
