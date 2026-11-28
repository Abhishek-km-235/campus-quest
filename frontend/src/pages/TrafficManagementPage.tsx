import React, { useState } from 'react';
import { LocationItem, PathwayItem, TrafficLevel } from '../types';
import { api } from '../api';
import { 
  ShieldAlert, AlertTriangle, CheckCircle2, Lock, Unlock, 
  Flame, Gauge, Footprints, RefreshCw, SlidersHorizontal 
} from 'lucide-react';

interface TrafficManagementPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  onRefreshData?: () => void;
}

export const TrafficManagementPage: React.FC<TrafficManagementPageProps> = ({
  locations,
  pathways,
  onRefreshData,
}) => {
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [filterTraffic, setFilterTraffic] = useState<string>('ALL');

  const handleSetTraffic = async (pathwayId: number, level: TrafficLevel) => {
    setUpdatingId(pathwayId);
    try {
      await api.updatePathwayTraffic(pathwayId, level);
      onRefreshData?.();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleClosure = async (pathwayId: number, currentStatus: boolean) => {
    setUpdatingId(pathwayId);
    try {
      await api.togglePathwayClosure(pathwayId, !currentStatus);
      onRefreshData?.();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredPathways = pathways.filter((p) => {
    if (filterTraffic === 'CLOSED') return !p.is_open;
    if (filterTraffic === 'ALL') return true;
    return p.traffic_level === filterTraffic;
  });

  const walkingSpeed = 1.4; // m/s

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-amber-500" />
            <span>Traffic & Pathway Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Simulate real-time walkway congestion, maintenance barricades, or peak hour foot traffic. All changes update shortest-path graphs instantly.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-semibold">
          {['ALL', 'LOW', 'MODERATE', 'HIGH', 'CLOSED'].map((f) => (
            <button
              key={f}
              onClick={() => setFilterTraffic(f)}
              className={`px-3 py-1.5 rounded-xl transition ${
                filterTraffic === f
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Traffic Rules Informational Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/50">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>LOW TRAFFIC (1.0x)</span>
          </div>
          <p className="text-[11px] text-emerald-700/90 dark:text-emerald-400 mt-1">
            Unrestricted transit cadence (~1.4 m/s). Minimal crowd resistance.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/50">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span>MODERATE TRAFFIC (1.5x)</span>
          </div>
          <p className="text-[11px] text-amber-700/90 dark:text-amber-400 mt-1">
            Passing student groups, class changeover period. Adds ~50% traversal time.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/60 dark:border-red-900/50">
          <div className="flex items-center gap-2 text-red-800 dark:text-red-300 font-bold text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
            <span>HIGH TRAFFIC (2.2x)</span>
          </div>
          <p className="text-[11px] text-red-700/90 dark:text-red-400 mt-1">
            Major bottleneck (event exit, food court rush). Significant traversal slowdown.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-xs">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span>CLOSED PATHWAY (∞)</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Pathway undergoing maintenance or cordoned off. Algorithm automatically reroutes.
          </p>
        </div>
      </div>

      {/* Pathways List Matrix */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
            <span>Corridor Pathway Network ({filteredPathways.length} Pathways)</span>
          </h2>
          <span className="text-xs text-slate-400">Real-time edge weight mutators</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredPathways.map((pathway) => {
            const mult = pathway.traffic_level === 'HIGH' ? 2.2 : pathway.traffic_level === 'MODERATE' ? 1.5 : 1.0;
            const estTime = Math.round((pathway.distance / walkingSpeed) * mult);
            const isBusy = updatingId === pathway.id;

            return (
              <div
                key={pathway.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                {/* Pathway Info */}
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      !pathway.is_open
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        : pathway.traffic_level === 'HIGH'
                        ? 'bg-red-50 dark:bg-red-950/60 text-red-500'
                        : pathway.traffic_level === 'MODERATE'
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-500'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500'
                    }`}
                  >
                    {!pathway.is_open ? <Lock className="w-4 h-4" /> : <Footprints className="w-4 h-4" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {pathway.source_name} ↔ {pathway.destination_name}
                      </h4>
                      {!pathway.is_open && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-bold uppercase">
                          Closed
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>Distance: <b className="text-slate-700 dark:text-slate-200">{pathway.distance}m</b></span>
                      <span>•</span>
                      <span>Estimated Pace: <b className="text-slate-700 dark:text-slate-200">~{estTime} sec</b></span>
                      <span>•</span>
                      <span>Multiplier: <b className="text-slate-700 dark:text-slate-200">{mult}x</b></span>
                    </div>
                  </div>
                </div>

                {/* Actions: Traffic Buttons & Closure Toggle */}
                <div className="flex items-center gap-3 self-end md:self-auto">
                  {/* Traffic Selector */}
                  <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                    {(['LOW', 'MODERATE', 'HIGH'] as TrafficLevel[]).map((level) => {
                      const isCurr = pathway.traffic_level === level;
                      let activeStyle = '';
                      if (level === 'LOW') activeStyle = 'bg-emerald-600 text-white';
                      if (level === 'MODERATE') activeStyle = 'bg-amber-500 text-white';
                      if (level === 'HIGH') activeStyle = 'bg-red-600 text-white';

                      return (
                        <button
                          key={level}
                          disabled={isBusy || !pathway.is_open}
                          onClick={() => handleSetTraffic(pathway.id, level)}
                          className={`px-2.5 py-1 rounded-lg transition disabled:opacity-40 ${
                            isCurr ? activeStyle : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>

                  {/* Closure Toggle Button */}
                  <button
                    disabled={isBusy}
                    onClick={() => handleToggleClosure(pathway.id, pathway.is_open)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      pathway.is_open
                        ? 'bg-slate-100 hover:bg-red-50 hover:text-red-600 dark:bg-slate-800 dark:hover:bg-red-950/60 dark:hover:text-red-400 text-slate-700 dark:text-slate-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    {pathway.is_open ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Close Path</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Reopen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
