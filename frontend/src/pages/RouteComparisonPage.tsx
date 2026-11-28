import React, { useState } from 'react';
import { LocationItem, PathwayItem, RouteResponse, RouteResult, NavigationMode } from '../types';
import { api } from '../api';
import { PageId } from '../components/Sidebar';
import { 
  GitCompare, ArrowRight, CheckCircle2, Clock, Footprints, 
  Navigation, AlertTriangle, Layers, Sparkles 
} from 'lucide-react';

interface RouteComparisonPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  setCurrentPage: (page: PageId) => void;
  onSelectRouteForNav: (startId: number, destId: number, mode: NavigationMode) => void;
}

export const RouteComparisonPage: React.FC<RouteComparisonPageProps> = ({
  locations,
  pathways,
  setCurrentPage,
  onSelectRouteForNav,
}) => {
  const [startId, setStartId] = useState<number>(locations[0]?.id || 1);
  const [destId, setDestId] = useState<number>(
    locations.find((l) => l.name === 'Auditorium')?.id || (locations.length > 1 ? locations[1].id : 5)
  );

  const [shortestResult, setShortestResult] = useState<RouteResult | null>(null);
  const [fastestResult, setFastestResult] = useState<RouteResult | null>(null);
  const [trafficAwareResult, setTrafficAwareResult] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCompare = async () => {
    if (startId === destId) {
      setErrorMsg('Starting building and destination must be different.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const [resDist, resFast, resTraffic] = await Promise.all([
        api.calculateRoute(startId, destId, 'shortest_distance'),
        api.calculateRoute(startId, destId, 'fastest_time'),
        api.calculateRoute(startId, destId, 'traffic_aware'),
      ]);

      if (resDist.success && resDist.recommended_route) {
        setShortestResult(resDist.recommended_route);
      } else {
        setShortestResult(null);
      }

      if (resFast.success && resFast.recommended_route) {
        setFastestResult(resFast.recommended_route);
      } else {
        setFastestResult(null);
      }

      if (resTraffic.success && resTraffic.recommended_route) {
        setTrafficAwareResult(resTraffic.recommended_route);
      } else {
        setTrafficAwareResult(null);
      }

      if (!resDist.success && !resFast.success) {
        setErrorMsg('No passable route exists between these locations with current pathway open/closed settings.');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Comparison calculation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <GitCompare className="w-6 h-6 text-indigo-500" />
          <span>Multi-Route Algorithm Comparison</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Evaluate how physical distance, pedestrian walking speed, and live corridor congestion yield different optimal trajectories.
        </p>
      </div>

      {/* Selectors Bar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Starting Location
            </label>
            <select
              value={startId}
              onChange={(e) => setStartId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {locations.map((loc) => (
                <option key={`cmp-start-${loc.id}`} value={loc.id}>
                  {loc.name} ({loc.category})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Target Destination
            </label>
            <select
              value={destId}
              onChange={(e) => setDestId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {locations.map((loc) => (
                <option key={`cmp-dest-${loc.id}`} value={loc.id}>
                  {loc.name} ({loc.category})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleCompare}
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-sm shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {isLoading ? (
              <span>Comparing Modes...</span>
            ) : (
              <>
                <GitCompare className="w-4 h-4" />
                <span>Compare All 3 Modes</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-400 font-medium">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Comparison Cards Grid */}
      {(shortestResult || fastestResult || trafficAwareResult) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-top-3 duration-300">
          {/* 1. Shortest Distance */}
          {shortestResult && (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                    Mode 1: Shortest Distance
                  </span>
                  <span className="text-xs text-slate-400">{shortestResult.stops_count} stops</span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    {shortestResult.total_distance} <span className="text-sm font-normal text-slate-500">meters</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Est. Time: {Math.round(shortestResult.estimated_time)} sec</span>
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Trajectory:
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                    {shortestResult.route_names.join(' → ')}
                  </p>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                  Pure Dijkstra algorithm minimizing metric edge length regardless of pedestrian crowding.
                </p>
              </div>

              <button
                onClick={() => {
                  onSelectRouteForNav(startId, destId, 'shortest_distance');
                  setCurrentPage('navigator');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <span>Navigate This Route</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 2. Fastest Walking Time */}
          {fastestResult && (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-emerald-500/40 dark:border-emerald-500/30 shadow-md shadow-emerald-500/5 flex flex-col justify-between space-y-4 relative">
              <span className="absolute -top-3 right-6 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                Fastest Cadence
              </span>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                    Mode 2: Fastest Time
                  </span>
                  <span className="text-xs text-slate-400">{fastestResult.stops_count} stops</span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white text-emerald-600 dark:text-emerald-400">
                    {Math.round(fastestResult.estimated_time)} <span className="text-sm font-normal text-slate-500">sec</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Footprints className="w-3.5 h-3.5" />
                    <span>Distance: {fastestResult.total_distance} meters</span>
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Trajectory:
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                    {fastestResult.route_names.join(' → ')}
                  </p>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                  Minimizes total seconds by balancing physical distance against pathway traffic multipliers.
                </p>
              </div>

              <button
                onClick={() => {
                  onSelectRouteForNav(startId, destId, 'fastest_time');
                  setCurrentPage('navigator');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20"
              >
                <span>Navigate This Route</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 3. Traffic-Aware Route */}
          {trafficAwareResult && (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-indigo-500/40 dark:border-indigo-500/30 shadow-md shadow-indigo-500/5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900">
                    Mode 3: Traffic-Aware
                  </span>
                  <span className="text-xs text-slate-400">{trafficAwareResult.stops_count} stops</span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white text-indigo-600 dark:text-indigo-400">
                    {Math.round(trafficAwareResult.estimated_time)} <span className="text-sm font-normal text-slate-500">sec</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Footprints className="w-3.5 h-3.5" />
                    <span>Distance: {trafficAwareResult.total_distance} meters</span>
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Trajectory:
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                    {trafficAwareResult.route_names.join(' → ')}
                  </p>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                  Actively penalizes congested corridor choke points, favoring open, pleasant walkways.
                </p>
              </div>

              <button
                onClick={() => {
                  onSelectRouteForNav(startId, destId, 'traffic_aware');
                  setCurrentPage('navigator');
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-600/20"
              >
                <span>Navigate This Route</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
