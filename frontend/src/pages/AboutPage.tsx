import React from 'react';
import { 
  Info, Compass, Cpu, Layers, GitBranch, Binary, 
  TrendingUp, CheckCircle2, ShieldCheck, Footprints 
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-indigo-200 dark:border-indigo-800">
          <Compass className="w-3.5 h-3.5" />
          <span>Project Specification Documentation</span>
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Campus Quest – Smart Campus Navigation System
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
          An intelligent web application based on Graph Theory, Dijkstra's Shortest Path Algorithm, dynamic traffic weighting, and machine learning models for accurate travel time predictions across educational campuses.
        </p>
      </div>

      {/* Tech Stack Badges */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-500" />
          <span>Technologies & Architecture</span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Frontend</span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">React 19 + TypeScript</p>
            <p className="text-slate-500 text-[11px]">Vite, Tailwind CSS, Lucide</p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Backend API</span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">Python FastAPI</p>
            <p className="text-slate-500 text-[11px]">Uvicorn, REST Endpoints</p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Database</span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">SQLite / SQLAlchemy</p>
            <p className="text-slate-500 text-[11px]">Relational Graph Schema</p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">AI / ML Engine</span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">Scikit-learn</p>
            <p className="text-slate-500 text-[11px]">Random Forest Regressor</p>
          </div>
        </div>
      </div>

      {/* Core DSA Concepts */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-indigo-500" />
          <span>Core Data Structures & Algorithms</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              <span>1. Graph Theory Representation</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Campus is modeled as a weighted undirected graph \(G = (V, E)\) where:
              <br />• <b>Vertices (\(V\))</b> represent campus buildings, gates, and facilities.
              <br />• <b>Edges (\(E\))</b> represent connecting walkable corridors and pathways.
              <br />• <b>Edge Weights (\(W\))</b> represent distance in meters or travel time in seconds.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>2. Dijkstra's Algorithm</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Utilizes a Min-Priority Queue (`heapq`) to greedily extract the lowest cumulative distance node:
              <br />• Time Complexity: O((V + E) log V)
              <br />• Guarantees optimal global shortest distance for non-negative weights.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>3. Traffic Multiplier Physics</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Travel Time is computed as:
              <br />
              <code className="text-[11px] bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-md inline-block my-1 font-mono">
                Travel Time = (Distance / 1.4 m/s) × Multiplier
              </code>
              <br />• LOW = 1.0x | MODERATE = 1.5x | HIGH = 2.2x | CLOSED = \(\infty\)
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
              <span>4. AI/ML Walking Prediction</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Trained on multi-variate campus historical walking telemetry (distance, crowd density, corridor turns, weather factors) via Scikit-learn Random Forest regression to provide empirical arrival estimates.
            </p>
          </div>
        </div>
      </div>

      {/* Algorithm Pseudocode Card */}
      <div className="p-6 rounded-3xl bg-slate-900 text-slate-100 shadow-xl space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400 text-[11px]">
          <span>dijkstra_shortest_path.py</span>
          <span>Greedy Shortest Path</span>
        </div>
        <pre className="overflow-x-auto text-emerald-400 text-[11px] leading-relaxed p-4 bg-slate-950 rounded-2xl border border-slate-800">
{`def dijkstra(graph, start, target, mode="shortest_distance"):
    dist = {node: float('inf') for node in graph}
    prev = {node: None for node in graph}
    dist[start] = 0.0
    pq = [(0.0, start)]

    while pq:
        curr_cost, u = heapq.heappop(pq)
        if curr_cost > dist[u]:
            continue
        if u == target:
            break

        for v, edge in graph.adj[u]:
            if not edge.is_open:
                continue
            weight = calculate_edge_weight(edge, mode)
            if dist[u] + weight < dist[v]:
                dist[v] = dist[u] + weight
                prev[v] = u
                heapq.heappush(pq, (dist[v], v))

    return reconstruct_path(prev, target)`}
        </pre>
      </div>
    </div>
  );
};
