import React, { useState, useEffect } from 'react';
import { LocationItem, PathwayItem, NavigationMode } from './types';
import { api, setCachedGraph } from './api';
import { Sidebar, PageId } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { NavigatorPage } from './pages/NavigatorPage';
import { CampusMapPage } from './pages/CampusMapPage';
import { TrafficManagementPage } from './pages/TrafficManagementPage';
import { RouteComparisonPage } from './pages/RouteComparisonPage';
import { CampusManagementPage } from './pages/CampusManagementPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AboutPage } from './pages/AboutPage';
import { Menu, X, Compass, Moon, Sun, RefreshCw } from 'lucide-react';

export function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Core Campus Graph Data
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [pathways, setPathways] = useState<PathwayItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  // Quick navigation state passed between pages
  const [navStartId, setNavStartId] = useState<number | null>(null);
  const [navDestId, setNavDestId] = useState<number | null>(null);

  // Dark mode effect on <html> tag
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Static fallback data (used when backend is unreachable, e.g. on Vercel)
  const STATIC_LOCATIONS: LocationItem[] = [
    { id: 1, name: 'Main Gate',   description: 'Primary campus entrance and transit drop-off point.', icon: 'door-open',      x_position: 120, y_position: 240, category: 'Entrance'  },
    { id: 2, name: 'MCA Block',   description: 'Department of Computer Applications and postgraduate labs.', icon: 'graduation-cap', x_position: 300, y_position: 130, category: 'Academic'  },
    { id: 3, name: 'CSE Block',   description: 'Computer Science & Engineering block and faculty rooms.', icon: 'laptop',         x_position: 300, y_position: 350, category: 'Academic'  },
    { id: 4, name: 'Library',     description: 'Central Campus Library, study spaces & e-resource center.', icon: 'book-open',      x_position: 480, y_position: 240, category: 'Resource'  },
    { id: 5, name: 'Auditorium',  description: 'Main Convention Hall for university events and symposiums.', icon: 'mic',            x_position: 660, y_position: 130, category: 'Cultural'  },
  ];

  const STATIC_PATHWAYS: PathwayItem[] = [
    { id: 1, source_location_id: 1, destination_location_id: 2, distance: 100, traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'Main Gate', destination_name: 'MCA Block'  },
    { id: 2, source_location_id: 1, destination_location_id: 3, distance: 150, traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'Main Gate', destination_name: 'CSE Block'  },
    { id: 3, source_location_id: 2, destination_location_id: 4, distance: 80,  traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'MCA Block', destination_name: 'Library'    },
    { id: 4, source_location_id: 3, destination_location_id: 4, distance: 50,  traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'CSE Block', destination_name: 'Library'    },
    { id: 5, source_location_id: 2, destination_location_id: 5, distance: 120, traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'MCA Block', destination_name: 'Auditorium' },
    { id: 6, source_location_id: 4, destination_location_id: 5, distance: 60,  traffic_level: 'LOW',  is_open: true, surface_type: 'Paved Walkway', source_name: 'Library',   destination_name: 'Auditorium' },
  ];

  // Fetch campus graph data, fall back to static demo data if API unavailable
  const fetchData = async () => {
    try {
      const [locs, paths] = await Promise.all([
        api.getLocations(),
        api.getPathways(),
      ]);
      if (locs.length > 0) {
        setLocations(locs);
        setPathways(paths);
        setCachedGraph(locs, paths);
      } else {
        setLocations(STATIC_LOCATIONS);
        setPathways(STATIC_PATHWAYS);
        setCachedGraph(STATIC_LOCATIONS, STATIC_PATHWAYS);
      }
    } catch (e) {
      console.error('Backend unreachable – using static demo data:', e);
      setLocations(STATIC_LOCATIONS);
      setPathways(STATIC_PATHWAYS);
      setCachedGraph(STATIC_LOCATIONS, STATIC_PATHWAYS);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Demo Campus Reset
  const handleResetDemo = async () => {
    if (!window.confirm('Reset campus graph to the default demo data? Any custom buildings will be reset.')) {
      return;
    }
    setIsResetting(true);
    try {
      await api.resetDemoCampus();
      await fetchData();
      alert('Demo campus loaded successfully with default locations and pathways!');
    } catch (e: any) {
      alert(e.message || 'Failed to reset demo campus');
    } finally {
      setIsResetting(false);
    }
  };

  // Quick Start Jump
  const handleQuickStart = (startId: number, destId: number) => {
    setNavStartId(startId);
    setNavDestId(destId);
    setCurrentPage('navigator');
  };

  // Select Route from Comparison Page
  const handleSelectRouteForNav = (startId: number, destId: number, mode: NavigationMode) => {
    setNavStartId(startId);
    setNavDestId(destId);
    setCurrentPage('navigator');
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onResetDemo={handleResetDemo}
          isResetting={isResetting}
        />
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div
        className={`fixed top-0 bottom-0 left-0 w-64 z-50 transform transition-transform duration-200 ease-in-out md:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={(p) => {
            setCurrentPage(p);
            setMobileMenuOpen(false);
          }}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onResetDemo={handleResetDemo}
          isResetting={isResetting}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Mobile Bar */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm">Campus Quest</span>
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          {isLoadingData ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm font-semibold text-slate-500">
                Initializing Campus Graph & Dijkstra Engine...
              </p>
            </div>
          ) : (
            <>
              {currentPage === 'dashboard' && (
                <DashboardPage
                  locations={locations}
                  pathways={pathways}
                  setCurrentPage={setCurrentPage}
                  onQuickStart={handleQuickStart}
                />
              )}

              {currentPage === 'navigator' && (
                <NavigatorPage
                  locations={locations}
                  pathways={pathways}
                  initialStartId={navStartId}
                  initialDestId={navDestId}
                  onRefreshData={fetchData}
                />
              )}

              {currentPage === 'map' && (
                <CampusMapPage
                  locations={locations}
                  pathways={pathways}
                  onRefreshData={fetchData}
                />
              )}

              {currentPage === 'traffic' && (
                <TrafficManagementPage
                  locations={locations}
                  pathways={pathways}
                  onRefreshData={fetchData}
                />
              )}

              {currentPage === 'comparison' && (
                <RouteComparisonPage
                  locations={locations}
                  pathways={pathways}
                  setCurrentPage={setCurrentPage}
                  onSelectRouteForNav={handleSelectRouteForNav}
                />
              )}

              {currentPage === 'admin' && (
                <CampusManagementPage
                  locations={locations}
                  pathways={pathways}
                  onRefreshData={fetchData}
                  onResetDemo={handleResetDemo}
                />
              )}

              {currentPage === 'analytics' && <AnalyticsPage />}

              {currentPage === 'about' && <AboutPage />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
