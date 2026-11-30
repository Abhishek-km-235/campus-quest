import React, { useState, useEffect, useRef } from 'react';
import { LocationItem, PathwayItem, RouteResponse, RouteResult, NavigationMode } from '../types';
import { api } from '../api';
import { CampusMapGraph } from '../components/CampusMapGraph';
import { 
  Navigation, ArrowLeftRight, RotateCcw, Play, Pause, Square, 
  RotateCw, Clock, Footprints, AlertCircle, CheckCircle2, Sparkles, 
  ArrowRight, Check
} from 'lucide-react';

interface NavigatorPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  initialStartId?: number | null;
  initialDestId?: number | null;
  onRefreshData?: () => void;
}

export const NavigatorPage: React.FC<NavigatorPageProps> = ({
  locations,
  pathways,
  initialStartId,
  initialDestId,
}) => {
  // Navigation form state
  const [startId, setStartId] = useState<number | ''>(
    initialStartId || (locations.length > 0 ? locations[0].id : '')
  );
  const [destId, setDestId] = useState<number | ''>(
    initialDestId ||
      (locations.find((l) => l.name === 'Auditorium')?.id ||
        (locations.length > 1 ? locations[1].id : ''))
  );
  const [mode, setMode] = useState<NavigationMode>('shortest_distance');

  // Route state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [routeResponse, setRouteResponse] = useState<RouteResponse | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);

  // Simulation state
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [stepProgress, setStepProgress] = useState<number>(0); // 0 to 1
  const [simCompleted, setSimCompleted] = useState<boolean>(false);

  // Remaining metrics during simulation
  const [remainingDistance, setRemainingDistance] = useState<number>(0);
  const [remainingTime, setRemainingTime] = useState<number>(0);

  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const lastMetricUpdateRef = useRef<number>(0);

  // Sync if initial props change
  useEffect(() => {
    if (initialStartId) setStartId(initialStartId);
    if (initialDestId) setDestId(initialDestId);
  }, [initialStartId, initialDestId]);

  // Execute Dijkstra Route Calculation
  const handleCalculateRoute = async (targetMode = mode) => {
    if (!startId || !destId) {
      setErrorMsg('Please select both a start and destination.');
      return;
    }

    if (startId === destId) {
      setErrorMsg('Start and destination cannot be the same.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    stopSimulation();

    try {
      const res = await api.calculateRoute(Number(startId), Number(destId), targetMode);
      setRouteResponse(res);

      if (res.success && res.recommended_route) {
        setActiveRoute(res.recommended_route);
        setRemainingDistance(res.recommended_route.total_distance);
        setRemainingTime(res.recommended_route.estimated_time);

        // Silent log to backend
        const startName = locations.find((l) => l.id === startId)?.name || 'Start';
        const destName = locations.find((l) => l.id === destId)?.name || 'Destination';
        api.logNavigation({
          start_location: startName,
          destination: destName,
          selected_route: res.recommended_route.route_names.join(' → '),
          total_distance: res.recommended_route.total_distance,
          estimated_time: res.recommended_route.estimated_time,
          navigation_mode: targetMode,
        }).catch(() => {});
      } else {
        setActiveRoute(null);
        setErrorMsg(res.message || 'No available route to this destination.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred while calculating shortest route.');
      setActiveRoute(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Swap Start & Destination
  const handleSwap = () => {
    const temp = startId;
    setStartId(destId);
    setDestId(temp);
    setErrorMsg(null);
  };

  // Reset Form
  const handleReset = () => {
    stopSimulation();
    setRouteResponse(null);
    setActiveRoute(null);
    setErrorMsg(null);
    setStartId(locations[0]?.id || '');
    setDestId(locations[1]?.id || '');
  };

  // ==========================================
  // BUTTERY SMOOTH SIMULATION ENGINE (NO JITTER)
  // ==========================================
  const startSimulation = () => {
    if (!activeRoute || activeRoute.route_nodes.length < 2) return;
    setIsSimulating(true);
    setIsPaused(false);
    setSimCompleted(false);
    setCurrentStepIdx(0);
    setStepProgress(0);
    setRemainingDistance(activeRoute.total_distance);
    setRemainingTime(activeRoute.estimated_time);
    lastTimeRef.current = performance.now();
    lastMetricUpdateRef.current = 0;
  };

  const pauseSimulation = () => {
    setIsPaused(true);
  };

  const resumeSimulation = () => {
    setIsPaused(false);
    lastTimeRef.current = performance.now();
  };

  const stopSimulation = () => {
    setIsSimulating(false);
    setIsPaused(false);
    setSimCompleted(false);
    setCurrentStepIdx(0);
    setStepProgress(0);
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const restartSimulation = () => {
    stopSimulation();
    startSimulation();
  };

  // Smooth step tick
  useEffect(() => {
    if (!isSimulating || isPaused || !activeRoute || !activeRoute.steps) return;

    const steps = activeRoute.steps;
    const totalSteps = steps.length;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const deltaSec = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const simulationSpeedMultiplier = 15.0;

      if (currentStepIdx < totalSteps) {
        const currentStep = steps[currentStepIdx];
        const stepDuration = Math.max(0.5, currentStep.time_seconds / simulationSpeedMultiplier);
        const progressIncrement = deltaSec / stepDuration;

        setStepProgress((prevProgress) => {
          const nextProgress = prevProgress + progressIncrement;

          // Throttled metric updates (only every 120ms to avoid re-rendering entire tree 60fps)
          if (now - lastMetricUpdateRef.current > 120) {
            lastMetricUpdateRef.current = now;
            const currentStepRemainingMeters = currentStep.distance * (1 - Math.min(1, nextProgress));
            const futureStepsMeters = steps
              .slice(currentStepIdx + 1)
              .reduce((acc, s) => acc + s.distance, 0);
            setRemainingDistance(Math.max(0, Math.round(currentStepRemainingMeters + futureStepsMeters)));

            const currentStepRemainingSec = currentStep.time_seconds * (1 - Math.min(1, nextProgress));
            const futureStepsSec = steps
              .slice(currentStepIdx + 1)
              .reduce((acc, s) => acc + s.time_seconds, 0);
            setRemainingTime(Math.max(0, Math.round(currentStepRemainingSec + futureStepsSec)));
          }

          if (nextProgress >= 1.0) {
            if (currentStepIdx + 1 < totalSteps) {
              setCurrentStepIdx((idx) => idx + 1);
              return 0;
            } else {
              setSimCompleted(true);
              setIsSimulating(false);
              setRemainingDistance(0);
              setRemainingTime(0);
              return 1.0;
            }
          }
          return nextProgress;
        });
      }

      if (isSimulating && !isPaused && !simCompleted) {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isSimulating, isPaused, currentStepIdx, activeRoute, simCompleted]);

  // Current node names during simulation
  const currentStepData = activeRoute?.steps?.[currentStepIdx];
  const currentLocName = currentStepData?.from_name || (activeRoute ? activeRoute.route_names[0] : '');
  const nextLocName = currentStepData?.to_name || (activeRoute ? activeRoute.route_names[activeRoute.route_names.length - 1] : '');

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-10">
      {/* Clean, Uncluttered Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Navigation className="w-5 h-5 text-indigo-500 fill-indigo-500" />
            <span>Campus Navigator</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dijkstra shortest path and traffic-aware campus routing.
          </p>
        </div>
      </div>

      {/* Main Grid: Controls on Left (4 cols), Map & Simulation on Right (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Form & Route Details */}
        <div className="lg:col-span-4 space-y-4">
          {/* SELECTION FORM CARD */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Route Points
              </span>
              <button
                onClick={handleReset}
                className="text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center gap-1 transition"
                title="Reset selections"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            {/* Starting Location */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>From</span>
              </label>
              <select
                value={startId}
                onChange={(e) => {
                  setStartId(Number(e.target.value));
                  setErrorMsg(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="" disabled>Select Start...</option>
                {locations.map((loc) => (
                  <option key={`start-opt-${loc.id}`} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center -my-1">
              <button
                type="button"
                onClick={handleSwap}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                title="Swap Start and Destination"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Destination Location */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                <span>To</span>
              </label>
              <select
                value={destId}
                onChange={(e) => {
                  setDestId(Number(e.target.value));
                  setErrorMsg(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="" disabled>Select Destination...</option>
                {locations.map((loc) => (
                  <option key={`dest-opt-${loc.id}`} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Navigation Mode Radio Pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mode
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'shortest_distance', label: 'Shortest' },
                  { id: 'fastest_time', label: 'Fastest' },
                  { id: 'traffic_aware', label: 'Traffic' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id as NavigationMode);
                      if (activeRoute) handleCalculateRoute(item.id as NavigationMode);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-center border text-xs font-medium transition ${
                      mode === item.id
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Validation Alert */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 flex items-start gap-2 text-red-700 dark:text-red-400 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <p className="font-medium">{errorMsg}</p>
              </div>
            )}

            {/* Find Route Button */}
            <button
              onClick={() => handleCalculateRoute(mode)}
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              {isLoading ? (
                <span>Calculating Route...</span>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5 fill-white" />
                  <span>Find Best Route</span>
                </>
              )}
            </button>
          </div>

          {/* ROUTE RESULT CARD */}
          {activeRoute && (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{activeRoute.title}</span>
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {activeRoute.stops_count} intermediate stop{activeRoute.stops_count === 1 ? '' : 's'}
                </span>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                    Total Distance
                  </span>
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {activeRoute.total_distance} <span className="text-xs font-normal text-slate-400">m</span>
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                    Walking Time
                  </span>
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {Math.floor(activeRoute.estimated_time / 60)}m {Math.round(activeRoute.estimated_time % 60)}s
                  </p>
                </div>
              </div>

              {/* Trajectory */}
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Path Sequence
                </p>
                <div className="flex flex-wrap items-center gap-1 text-xs font-semibold">
                  {activeRoute.route_names.map((name, i) => (
                    <React.Fragment key={i}>
                      <span
                        className={`px-2 py-0.5 rounded-lg ${
                          i === 0
                            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold'
                            : i === activeRoute.route_names.length - 1
                            ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {name}
                      </span>
                      {i < activeRoute.route_names.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Reason / Insight Pill */}
              <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-indigo-900 dark:text-indigo-200 font-medium">
                  {activeRoute.reason}
                </p>
              </div>

              {/* Simulation Button */}
              {!isSimulating && (
                <button
                  onClick={startSimulation}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Start Navigation Simulation</span>
                </button>
              )}

              {/* Alternative Routes Quick Pick */}
              {routeResponse && routeResponse.alternative_routes.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Alternative Paths
                  </span>
                  <div className="space-y-1.5">
                    {routeResponse.alternative_routes.map((alt) => {
                      const isSelected = activeRoute.route_id === alt.route_id;
                      return (
                        <div
                          key={alt.route_id}
                          onClick={() => {
                            stopSimulation();
                            setActiveRoute(alt);
                            setRemainingDistance(alt.total_distance);
                            setRemainingTime(alt.estimated_time);
                          }}
                          className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40'
                              : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30'
                          }`}
                        >
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {alt.title}
                            </span>
                            <span className="text-[11px] text-slate-400 ml-1.5">
                              ({alt.total_distance}m)
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {isSelected ? 'Active' : 'Switch'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Live Map & Clean Simulation HUD */}
        <div className="lg:col-span-8 space-y-3">
          {/* SIMULATION ACTIVE HUD (Turn-by-turn banner) */}
          {isSimulating && (
            <div className="p-4 rounded-2xl bg-indigo-900 text-white shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  <span className="font-bold text-xs tracking-wide">
                    Navigation Simulation Active
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {isPaused ? (
                    <button
                      onClick={resumeSimulation}
                      className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      <span>Resume</span>
                    </button>
                  ) : (
                    <button
                      onClick={pauseSimulation}
                      className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </button>
                  )}
                  <button
                    onClick={restartSimulation}
                    className="p-1 rounded-lg bg-white/20 hover:bg-white/30 text-white transition"
                    title="Restart"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={stopSimulation}
                    className="p-1 rounded-lg bg-red-500/80 hover:bg-red-500 text-white transition"
                    title="Stop"
                  >
                    <Square className="w-3.5 h-3.5 fill-white" />
                  </button>
                </div>
              </div>

              {/* Waypoint metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/10 p-2.5 rounded-xl text-xs">
                <div>
                  <span className="text-indigo-200 text-[10px] block font-bold uppercase">From</span>
                  <span className="font-bold text-white truncate block">{currentLocName}</span>
                </div>
                <div>
                  <span className="text-indigo-200 text-[10px] block font-bold uppercase">Towards</span>
                  <span className="font-bold text-white truncate block">{nextLocName}</span>
                </div>
                <div>
                  <span className="text-indigo-200 text-[10px] block font-bold uppercase">Remaining Dist</span>
                  <span className="font-black text-white">{remainingDistance} m</span>
                </div>
                <div>
                  <span className="text-indigo-200 text-[10px] block font-bold uppercase">Est. Time</span>
                  <span className="font-black text-white">{remainingTime} s</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-400 h-full"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((currentStepIdx + stepProgress) /
                          Math.max(1, activeRoute?.steps?.length || 1)) *
                          100
                      )
                    )}%`,
                  }}
                ></div>
              </div>
            </div>
          )}

          {/* SIMULATION COMPLETED BANNER */}
          {simCompleted && (
            <div className="p-3.5 rounded-2xl bg-emerald-600 text-white shadow-md flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 bg-white/20 rounded-full p-0.5" />
                <span className="font-bold text-xs">
                  Arrived at {activeRoute?.route_names[activeRoute.route_names.length - 1]}!
                </span>
              </div>
              <button
                onClick={restartSimulation}
                className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition"
              >
                Replay
              </button>
            </div>
          )}

          {/* CAMPUS GRAPH VIEW (Stable & Smooth) */}
          <CampusMapGraph
            locations={locations}
            pathways={pathways}
            selectedStartId={typeof startId === 'number' ? startId : null}
            selectedDestId={typeof destId === 'number' ? destId : null}
            activeRoute={activeRoute}
            simulatingStepIndex={isSimulating ? currentStepIdx : null}
            characterProgress={isSimulating ? stepProgress : 0}
            onSelectLocation={(loc, type) => {
              if (type === 'start') setStartId(loc.id);
              if (type === 'dest') setDestId(loc.id);
            }}
            interactive={true}
            height="580px"
          />
        </div>
      </div>
    </div>
  );
};
