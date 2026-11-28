import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { LocationItem, PathwayItem, RouteResult } from '../types';
import { 
  Building2, GraduationCap, Laptop, BookOpen, Mic, Utensils, 
  Car, Landmark, FlaskConical, Home, Trophy, ZoomIn, ZoomOut, RotateCcw, 
  Navigation, MapPin
} from 'lucide-react';

interface CampusMapGraphProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  selectedStartId?: number | null;
  selectedDestId?: number | null;
  activeRoute?: RouteResult | null;
  simulatingStepIndex?: number | null;
  characterProgress?: number; // 0 to 1 between current and next node
  onSelectLocation?: (loc: LocationItem, type: 'start' | 'dest') => void;
  onNodeDragEnd?: (id: number, x: number, y: number) => void;
  interactive?: boolean;
  height?: string | number;
}

// Icon mapper
export const renderLocationIcon = (iconName: string, className = "w-4 h-4") => {
  switch (iconName.toLowerCase()) {
    case 'door-open': return <MapPin className={className} />;
    case 'graduation-cap': return <GraduationCap className={className} />;
    case 'laptop': return <Laptop className={className} />;
    case 'book-open': return <BookOpen className={className} />;
    case 'mic': return <Mic className={className} />;
    case 'utensils': return <Utensils className={className} />;
    case 'car': return <Car className={className} />;
    case 'landmark': return <Landmark className={className} />;
    case 'flask-conical': return <FlaskConical className={className} />;
    case 'home': return <Home className={className} />;
    case 'trophy': return <Trophy className={className} />;
    default: return <Building2 className={className} />;
  }
};

export const CampusMapGraph: React.FC<CampusMapGraphProps> = ({
  locations,
  pathways,
  selectedStartId,
  selectedDestId,
  activeRoute,
  simulatingStepIndex = null,
  characterProgress = 0,
  onSelectLocation,
  onNodeDragEnd,
  interactive = true,
  height = '580px',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });

  // Dragging nodes
  const [draggingNodeId, setDraggingNodeId] = useState<number | null>(null);
  const [nodePositions, setNodePositions] = useState<Record<number, { x: number; y: number }>>({});
  const [selectedNodeInfo, setSelectedNodeInfo] = useState<LocationItem | null>(null);

  // Sync positions from props
  useEffect(() => {
    const posMap: Record<number, { x: number; y: number }> = {};
    locations.forEach((loc) => {
      posMap[loc.id] = { x: loc.x_position, y: loc.y_position };
    });
    setNodePositions(posMap);
  }, [locations]);

  // AUTO-FIT TO VIEW: Dynamically calculates bounding box and fits all nodes inside container
  const fitToView = useCallback(() => {
    if (!containerRef.current || locations.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    locations.forEach((loc) => {
      const pos = nodePositions[loc.id] || { x: loc.x_position, y: loc.y_position };
      minX = Math.min(minX, pos.x);
      maxX = Math.max(maxX, pos.x);
      minY = Math.min(minY, pos.y);
      maxY = Math.max(maxY, pos.y);
    });

    if (minX === Infinity) return;

    // Margins for node bubbles, building names, and bottom legend
    const padX = 70;
    const padYTop = 50;
    const padYBottom = 75;

    minX -= padX;
    maxX += padX;
    minY -= padYTop;
    maxY += padYBottom;

    const graphWidth = Math.max(120, maxX - minX);
    const graphHeight = Math.max(120, maxY - minY);

    const scaleX = rect.width / graphWidth;
    const scaleY = rect.height / graphHeight;
    const newZoom = Math.max(0.45, Math.min(1.2, Math.min(scaleX, scaleY) * 0.94));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const newPanX = (rect.width / 2) - (centerX * newZoom);
    const newPanY = (rect.height / 2) - (centerY * newZoom);

    setZoom(Number(newZoom.toFixed(2)));
    setPan({ x: Math.round(newPanX), y: Math.round(newPanY) });
  }, [locations, nodePositions]);

  // Initial fit on mount & when locations change
  useEffect(() => {
    fitToView();
  }, [locations.length]);

  // Auto-fit on window / container resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(() => {
      fitToView();
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [fitToView]);

  // Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === 'svg' || (e.target as HTMLElement).id === 'map-bg') {
      setIsPanning(true);
      setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y,
      });
    } else if (draggingNodeId !== null && interactive) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      const svgX = (clientX - pan.x) / zoom;
      const svgY = (clientY - pan.y) / zoom;

      setNodePositions((prev) => ({
        ...prev,
        [draggingNodeId]: { 
          x: Math.max(40, Math.min(1000, svgX)), 
          y: Math.max(40, Math.min(550, svgY)) 
        },
      }));
    }
  };

  const handleMouseUp = () => {
    if (isPanning) setIsPanning(false);
    if (draggingNodeId !== null) {
      const pos = nodePositions[draggingNodeId];
      if (pos && onNodeDragEnd) {
        onNodeDragEnd(draggingNodeId, Math.round(pos.x), Math.round(pos.y));
      }
      setDraggingNodeId(null);
    }
  };

  // Node position helper
  const getNodePos = (id: number) => {
    if (nodePositions[id]) return nodePositions[id];
    const loc = locations.find((l) => l.id === id);
    return loc ? { x: loc.x_position, y: loc.y_position } : { x: 100, y: 100 };
  };

  // Route edges set for quick lookup
  const routeEdgesSet = useMemo(() => {
    const set = new Set<string>();
    if (activeRoute && activeRoute.route_nodes) {
      const nodes = activeRoute.route_nodes;
      for (let i = 0; i < nodes.length - 1; i++) {
        const u = nodes[i];
        const v = nodes[i + 1];
        set.add(`${Math.min(u, v)}-${Math.max(u, v)}`);
      }
    }
    return set;
  }, [activeRoute]);

  const isEdgeInRoute = (u: number, v: number) => {
    return routeEdgesSet.has(`${Math.min(u, v)}-${Math.max(u, v)}`);
  };

  // Stable Edge styles
  const getEdgeStyle = (pathway: PathwayItem, inRoute: boolean) => {
    if (!pathway.is_open) {
      return {
        stroke: '#94a3b8',
        strokeDasharray: '5 5',
        strokeWidth: 2,
        opacity: 0.5,
      };
    }
    if (inRoute) {
      return {
        stroke: '#4f46e5',
        strokeWidth: 4.5,
        strokeDasharray: undefined,
        opacity: 1,
      };
    }
    switch (pathway.traffic_level) {
      case 'HIGH':
        return { stroke: '#ef4444', strokeWidth: 2.8, strokeDasharray: undefined, opacity: 0.85 };
      case 'MODERATE':
        return { stroke: '#f59e0b', strokeWidth: 2.6, strokeDasharray: undefined, opacity: 0.85 };
      case 'LOW':
      default:
        return { stroke: '#10b981', strokeWidth: 2.4, strokeDasharray: undefined, opacity: 0.75 };
    }
  };

  // Character animation coordinates
  let characterPos: { x: number; y: number } | null = null;
  if (
    simulatingStepIndex !== null &&
    activeRoute &&
    activeRoute.route_nodes &&
    activeRoute.route_nodes.length > 1
  ) {
    const nodes = activeRoute.route_nodes;
    const fromId = nodes[Math.min(simulatingStepIndex, nodes.length - 2)];
    const toId = nodes[Math.min(simulatingStepIndex + 1, nodes.length - 1)];

    const pFrom = getNodePos(fromId);
    const pTo = getNodePos(toId);

    if (simulatingStepIndex >= nodes.length - 1) {
      const lastPos = getNodePos(nodes[nodes.length - 1]);
      characterPos = { x: lastPos.x, y: lastPos.y };
    } else {
      characterPos = {
        x: pFrom.x + (pTo.x - pFrom.x) * characterProgress,
        y: pFrom.y + (pTo.y - pFrom.y) * characterProgress,
      };
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-950 shadow-inner select-none"
      style={{ height }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Zoom / Pan / Center Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <button
          onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
          title="Zoom In"
          className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.4, z - 0.15))}
          title="Zoom Out"
          className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={fitToView}
          title="Fit & Center Full Map"
          className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-xs font-medium text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span>Moderate</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
          <span>Heavy</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
          <span>Closed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
          <span>Selected Route</span>
        </div>
      </div>

      {/* Selected Node Details Card Popup */}
      {selectedNodeInfo && (
        <div className="absolute top-3 left-3 z-20 w-64 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-lg">
                {renderLocationIcon(selectedNodeInfo.icon, "w-4 h-4")}
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                  {selectedNodeInfo.name}
                </h4>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {selectedNodeInfo.category}
                </span>
              </div>
            </div>
            <button
              onClick={() => setSelectedNodeInfo(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
            >
              ✕
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                onSelectLocation?.(selectedNodeInfo, 'start');
                setSelectedNodeInfo(null);
              }}
              className="flex-1 py-1 px-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold"
            >
              Set Start
            </button>
            <button
              onClick={() => {
                onSelectLocation?.(selectedNodeInfo, 'dest');
                setSelectedNodeInfo(null);
              }}
              className="flex-1 py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
            >
              Set Destination
            </button>
          </div>
        </div>
      )}

      {/* SVG Canvas - Always auto-fits inside container */}
      <svg
        id="map-bg"
        className="w-full h-full cursor-grab active:cursor-grabbing"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <defs>
          <pattern id="campus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" className="fill-slate-300/50 dark:fill-slate-800/50" />
          </pattern>
        </defs>

        <rect id="map-bg" width="3000" height="2000" fill="url(#campus-grid)" />

        {/* 1. EDGES / PATHWAYS */}
        {pathways.map((pathway) => {
          const p1 = getNodePos(pathway.source_location_id);
          const p2 = getNodePos(pathway.destination_location_id);
          const inRoute = isEdgeInRoute(pathway.source_location_id, pathway.destination_location_id);
          const style = getEdgeStyle(pathway, inRoute);

          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;

          return (
            <g key={`edge-${pathway.id}`}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={style.stroke}
                strokeWidth={style.strokeWidth}
                strokeDasharray={style.strokeDasharray}
                opacity={style.opacity}
                strokeLinecap="round"
              />

              {/* Distance label pill */}
              <g transform={`translate(${midX}, ${midY})`} className="pointer-events-none">
                <rect
                  x="-18"
                  y="-9"
                  width="36"
                  height="18"
                  rx="9"
                  className={`${
                    inRoute
                      ? 'fill-indigo-600 text-white'
                      : !pathway.is_open
                      ? 'fill-slate-400 text-white'
                      : 'fill-white dark:fill-slate-800'
                  } stroke stroke-slate-200 dark:stroke-slate-700`}
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  className={`text-[9px] font-bold ${
                    inRoute || !pathway.is_open ? 'fill-white' : 'fill-slate-700 dark:fill-slate-300'
                  }`}
                >
                  {Math.round(pathway.distance)}m
                </text>
              </g>
            </g>
          );
        })}

        {/* 2. NODES / BUILDINGS */}
        {locations.map((loc) => {
          const pos = getNodePos(loc.id);
          const isStart = selectedStartId === loc.id;
          const isDest = selectedDestId === loc.id;
          const isInRoute = activeRoute?.route_nodes?.includes(loc.id);

          let nodeBg = 'fill-white dark:fill-slate-900';
          let borderStroke = 'stroke-slate-300 dark:stroke-slate-700';

          if (isStart) {
            nodeBg = 'fill-emerald-600';
            borderStroke = 'stroke-emerald-400';
          } else if (isDest) {
            nodeBg = 'fill-indigo-600';
            borderStroke = 'stroke-indigo-400';
          } else if (isInRoute) {
            nodeBg = 'fill-indigo-50 dark:fill-slate-800';
            borderStroke = 'stroke-indigo-500';
          }

          return (
            <g
              key={`node-${loc.id}`}
              transform={`translate(${pos.x}, ${pos.y})`}
              className="cursor-pointer"
              onMouseDown={(e) => {
                e.stopPropagation();
                if (interactive) setDraggingNodeId(loc.id);
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedNodeInfo(loc);
              }}
            >
              {/* Highlight Aura */}
              {(isStart || isDest) && (
                <circle
                  r="27"
                  className={isStart ? 'fill-emerald-500/15 stroke-emerald-500/30' : 'fill-indigo-500/15 stroke-indigo-500/30'}
                  strokeWidth="1.5"
                />
              )}

              {/* Main Node Circle */}
              <circle
                r="20"
                className={`${nodeBg} ${borderStroke}`}
                strokeWidth={isStart || isDest ? '2.5' : '1.5'}
              />

              {/* Icon */}
              <g transform="translate(-8, -8)" className={isStart || isDest ? 'text-white' : 'text-slate-700 dark:text-slate-200'}>
                {renderLocationIcon(loc.icon, 'w-4 h-4')}
              </g>

              {/* Building Name Pill */}
              <g transform="translate(0, 28)">
                <rect
                  x="-50"
                  y="-9"
                  width="100"
                  height="18"
                  rx="9"
                  className="fill-white/95 dark:fill-slate-900/95 stroke stroke-slate-200 dark:stroke-slate-800 shadow-xs"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  className="text-[10px] font-semibold fill-slate-800 dark:fill-slate-200"
                >
                  {loc.name.length > 14 ? loc.name.slice(0, 12) + '..' : loc.name}
                </text>
              </g>

              {/* Start / Goal Indicators */}
              {isStart && (
                <g transform="translate(13, -15)">
                  <circle r="8" className="fill-emerald-500 stroke-white dark:stroke-slate-900" strokeWidth="1.5" />
                  <text x="0" y="2.5" textAnchor="middle" className="text-[8px] font-bold fill-white">
                    A
                  </text>
                </g>
              )}
              {isDest && (
                <g transform="translate(13, -15)">
                  <circle r="8" className="fill-indigo-600 stroke-white dark:stroke-slate-900" strokeWidth="1.5" />
                  <text x="0" y="2.5" textAnchor="middle" className="text-[8px] font-bold fill-white">
                    B
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 3. ROCK-SOLID ANIMATED CHARACTER MARKER */}
        {characterPos && (
          <g
            transform={`translate(${characterPos.x}, ${characterPos.y})`}
            className="pointer-events-none"
            style={{ willChange: 'transform' }}
          >
            <circle r="22" className="fill-amber-400/20 stroke-amber-400/40" strokeWidth="1.5" />
            <circle
              r="15"
              className="fill-amber-500 stroke-white dark:stroke-slate-900 shadow-md"
              strokeWidth="2"
            />
            <g transform="translate(-7, -7)" className="text-white">
              <Navigation className="w-3.5 h-3.5 fill-white" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
