import React, { useEffect, useState } from 'react';
import { AnalyticsData } from '../types';
import { api } from '../api';
import { 
  BarChart3, Footprints, Clock, CheckCircle2, ShieldAlert, 
  TrendingUp, Compass, Flame 
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Cell, AreaChart, Area 
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getAnalytics()
      .then((res) => setData(res))
      .catch((e) => console.error(e))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-500" />
          <span>Campus Mobility & Navigation Analytics</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Historical routing diagnostics, pedestrian volume distributions, and transit corridor health.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <Footprints className="w-3.5 h-3.5 text-indigo-500" />
            <span>Avg Journey Distance</span>
          </p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {data.avg_distance} <span className="text-xs font-normal text-slate-500">meters</span>
          </h3>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Standard Pedestrian Trajectory</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-500" />
            <span>Avg Walking Time</span>
          </p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {Math.floor(data.avg_time / 60)}m {Math.round(data.avg_time % 60)}s
          </h3>
          <span className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium">At 1.4 m/s Cadence</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Total Navigations Run</span>
          </p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {data.total_simulations}
          </h3>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Dijkstra Routes Logged</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Closed Pathways</span>
          </p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {data.closed_pathways_count}
          </h3>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            {data.closed_pathways_count > 0 ? 'Detour routing enabled' : 'All corridors open'}
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Destination Popularity */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Most Frequently Selected Destinations</span>
            </h3>
            <span className="text-[11px] text-slate-400">Total Visits</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.popular_destinations} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {data.popular_destinations.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Most Frequented Pathways */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-indigo-500" />
              <span>Highest Volume Walkway Corridors</span>
            </h3>
            <span className="text-[11px] text-slate-400">Transit Crossings</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={data.frequent_pathways}
                margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="pathway_name" type="category" tick={{ fontSize: 10 }} width={120} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#4f46e5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
