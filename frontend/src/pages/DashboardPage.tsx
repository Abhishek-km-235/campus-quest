import React, { useState } from 'react';
import { LocationItem, PathwayItem } from '../types';
import { PageId } from '../components/Sidebar';
import { CampusMapGraph } from '../components/CampusMapGraph';
import { 
  Navigation, MapPin, Building2, Footprints, ShieldCheck, 
  ArrowRight, Flame, ShieldAlert, Sparkles
} from 'lucide-react';

interface DashboardPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  setCurrentPage: (page: PageId) => void;
  onQuickStart: (startId: number, destId: number) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  locations,
  pathways,
  setCurrentPage,
  onQuickStart,
}) => {
  const [quickStartId, setQuickStartId] = useState<number>(locations[0]?.id || 1);
  const [quickDestId, setQuickDestId] = useState<number>(
    locations.find((l) => l.name === 'Auditorium')?.id || locations[locations.length - 1]?.id || 5
  );

  const totalLocations = locations.length;
  const totalPathways = pathways.length;
  const closedPathways = pathways.filter((p) => !p.is_open).length;
  const availableRoutes = totalPathways - closedPathways;

  // Handle Quick Start Navigation
  const handleStartNav = () => {
    if (quickStartId && quickDestId) {
      onQuickStart(quickStartId, quickDestId);
      setCurrentPage('navigator');
    }
  };

  const popularDestinations = [
    { name: 'Auditorium', category: 'Events Hall' },
    { name: 'Library', category: 'Study & Research' },
    { name: 'MCA Block', category: 'Academic Lab' },
    { name: 'CSE Block', category: 'Academic Department' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-900 text-white p-7 sm:p-8 shadow-lg shadow-indigo-600/10">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-indigo-100">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Smart Campus Navigation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome to Campus Quest
          </h1>
          <p className="text-sm text-indigo-100/90 leading-relaxed font-normal">
            Find the smartest way around your campus. Navigate between buildings using Dijkstra shortest paths, live congestion awareness, and obstacle detours.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setCurrentPage('navigator')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-indigo-700 hover:bg-indigo-50 font-bold rounded-xl shadow-md transition-transform active:scale-95 text-xs"
            >
              <Navigation className="w-4 h-4 fill-indigo-700" />
              <span>Start Navigation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setCurrentPage('map')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-800/60 hover:bg-indigo-800/90 text-white font-medium rounded-xl border border-indigo-400/30 transition text-xs"
            >
              <span>Explore Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Clean Statistic Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Locations */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Locations</p>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{totalLocations}</h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Mapped Buildings</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        {/* Total Pathways */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Pathways</p>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{totalPathways}</h3>
            <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold">Connecting Corridors</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Footprints className="w-5 h-5" />
          </div>
        </div>

        {/* Available Routes */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Available Pathways</p>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{availableRoutes}</h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Open Corridors</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Closed Pathways */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Closed Pathways</p>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{closedPathways}</h3>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
              {closedPathways > 0 ? 'Detours Active' : 'All Clear'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick Navigation & Popular Destinations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Quick Navigation Card */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Quick Navigation</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compute the shortest pathway between two campus locations.
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
              Instant
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Starting Location
              </label>
              <select
                value={quickStartId}
                onChange={(e) => setQuickStartId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {locations.map((loc) => (
                  <option key={`start-${loc.id}`} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Destination
              </label>
              <select
                value={quickDestId}
                onChange={(e) => setQuickDestId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {locations.map((loc) => (
                  <option key={`dest-${loc.id}`} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-end">
            <button
              onClick={handleStartNav}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition"
            >
              <Navigation className="w-3.5 h-3.5 fill-white" />
              <span>Calculate Route</span>
            </button>
          </div>
        </div>

        {/* Popular Destinations */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Popular Spots</span>
            </h2>
          </div>

          <div className="space-y-2">
            {popularDestinations.map((dest, idx) => {
              const loc = locations.find((l) => l.name.toLowerCase() === dest.name.toLowerCase());
              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (loc) {
                      setQuickDestId(loc.id);
                      onQuickStart(quickStartId, loc.id);
                      setCurrentPage('navigator');
                    }
                  }}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-100 dark:border-slate-800 cursor-pointer transition flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                        {dest.name}
                      </h4>
                      <p className="text-[10px] text-slate-400">{dest.category}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3 h-3 text-slate-300 group-hover:text-indigo-500 transition" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Campus Map Preview */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Campus Map Preview</h2>
          <button
            onClick={() => setCurrentPage('map')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            <span>Full Map Screen</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <CampusMapGraph
          locations={locations}
          pathways={pathways}
          selectedStartId={quickStartId}
          selectedDestId={quickDestId}
          interactive={false}
          height="340px"
        />
      </div>
    </div>
  );
};
