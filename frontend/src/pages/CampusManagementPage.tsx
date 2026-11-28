import React, { useState } from 'react';
import { LocationItem, PathwayItem, TrafficLevel } from '../types';
import { api } from '../api';
import { renderLocationIcon } from '../components/CampusMapGraph';
import { 
  Settings2, Plus, Edit2, Trash2, Link2, Footprints, Building2, 
  Check, X, AlertTriangle, RefreshCw, Save 
} from 'lucide-react';

interface CampusManagementPageProps {
  locations: LocationItem[];
  pathways: PathwayItem[];
  onRefreshData?: () => void;
  onResetDemo?: () => void;
}

export const CampusManagementPage: React.FC<CampusManagementPageProps> = ({
  locations,
  pathways,
  onRefreshData,
  onResetDemo,
}) => {
  const [activeTab, setActiveTab] = useState<'locations' | 'pathways'>('locations');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Location Form State
  const [newLocName, setNewLocName] = useState('');
  const [newLocDesc, setNewLocDesc] = useState('');
  const [newLocCategory, setNewLocCategory] = useState('Academic');
  const [newLocIcon, setNewLocIcon] = useState('building');

  // Edit Location State
  const [editingLocId, setEditingLocId] = useState<number | null>(null);
  const [editLocName, setEditLocName] = useState('');
  const [editLocCategory, setEditLocCategory] = useState('');

  // New Pathway Form State
  const [newSrcId, setNewSrcId] = useState<number>(locations[0]?.id || 1);
  const [newDstId, setNewDstId] = useState<number>(locations[1]?.id || 2);
  const [newDist, setNewDist] = useState<number>(100);
  const [newTraffic, setNewTraffic] = useState<TrafficLevel>('LOW');

  // Edit Pathway State
  const [editingPathId, setEditingPathId] = useState<number | null>(null);
  const [editDist, setEditDist] = useState<number>(100);

  // Helper to show flash message
  const flash = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  // 1. Location Actions
  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) {
      flash('Building name is required', 'error');
      return;
    }
    try {
      await api.createLocation({
        name: newLocName.trim(),
        description: newLocDesc.trim(),
        category: newLocCategory,
        icon: newLocIcon,
        x_position: Math.round(200 + Math.random() * 400),
        y_position: Math.round(150 + Math.random() * 300),
      });
      flash(`Building '${newLocName}' added successfully!`);
      setNewLocName('');
      setNewLocDesc('');
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to create building', 'error');
    }
  };

  const handleUpdateLocation = async (id: number) => {
    try {
      await api.updateLocation(id, {
        name: editLocName.trim(),
        category: editLocCategory,
      });
      flash('Building updated successfully.');
      setEditingLocId(null);
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to update building', 'error');
    }
  };

  const handleDeleteLocation = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete '${name}'? All connected pathways will be removed.`)) {
      return;
    }
    try {
      await api.deleteLocation(id);
      flash(`Building '${name}' and its pathways deleted.`);
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to delete building', 'error');
    }
  };

  // 2. Pathway Actions
  const handleCreatePathway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newSrcId === newDstId) {
      flash('Source and destination locations cannot be the same', 'error');
      return;
    }
    try {
      await api.createPathway({
        source_location_id: newSrcId,
        destination_location_id: newDstId,
        distance: Number(newDist),
        traffic_level: newTraffic,
        is_open: true,
      });
      flash('Pathway created successfully!');
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to create pathway', 'error');
    }
  };

  const handleUpdatePathway = async (id: number) => {
    try {
      await api.updatePathway(id, { distance: Number(editDist) });
      flash('Pathway distance updated.');
      setEditingPathId(null);
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to update pathway', 'error');
    }
  };

  const handleDeletePathway = async (id: number) => {
    if (!window.confirm('Delete this pathway connection?')) return;
    try {
      await api.deletePathway(id);
      flash('Pathway deleted.');
      onRefreshData?.();
    } catch (e: any) {
      flash(e.message || 'Failed to delete pathway', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Settings2 className="w-6 h-6 text-indigo-500" />
            <span>Campus Management & Admin Console</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure campus buildings, define walkable pathway connections, update distance metrics, and manage graph topology.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-bold">
          <button
            onClick={() => setActiveTab('locations')}
            className={`px-4 py-2 rounded-xl transition ${
              activeTab === 'locations'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Buildings ({locations.length})
          </button>
          <button
            onClick={() => setActiveTab('pathways')}
            className={`px-4 py-2 rounded-xl transition ${
              activeTab === 'pathways'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Pathways ({pathways.length})
          </button>
        </div>
      </div>

      {/* Status Alert Notification */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 transition animate-in fade-in ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
          }`}
        >
          {statusMsg.type === 'success' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* TAB 1: LOCATIONS MANAGEMENT */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Building Form (4 cols) */}
          <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-500" />
              <span>Add New Building</span>
            </h2>

            <form onSubmit={handleCreateLocation} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Building Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Science Complex"
                  value={newLocName}
                  onChange={(e) => setNewLocName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  value={newLocCategory}
                  onChange={(e) => setNewLocCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Academic">Academic</option>
                  <option value="Resource">Resource / Library</option>
                  <option value="Administration">Administration</option>
                  <option value="Cultural">Cultural / Event</option>
                  <option value="Recreation">Recreation / Food</option>
                  <option value="Residential">Residential / Hostel</option>
                  <option value="Sports">Sports</option>
                  <option value="Service">Service / Transit</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Icon Identifier
                </label>
                <select
                  value={newLocIcon}
                  onChange={(e) => setNewLocIcon(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="building">Standard Building</option>
                  <option value="graduation-cap">Graduation Cap</option>
                  <option value="laptop">Laptop / Tech</option>
                  <option value="book-open">Book / Library</option>
                  <option value="mic">Auditorium / Mic</option>
                  <option value="utensils">Canteen / Food</option>
                  <option value="car">Parking / Transit</option>
                  <option value="landmark">Administration</option>
                  <option value="flask-conical">Laboratory</option>
                  <option value="home">Hostel / Home</option>
                  <option value="trophy">Sports Ground</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Campus location details..."
                  value={newLocDesc}
                  onChange={(e) => setNewLocDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Building to Graph</span>
              </button>
            </form>
          </div>

          {/* Locations Table (8 cols) */}
          <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Campus Locations Matrix</span>
              <span className="text-xs text-slate-400 font-normal">
                Click pencil to edit inline
              </span>
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px]">
                    <th className="pb-3 px-3">Icon</th>
                    <th className="pb-3 px-3">Building Name</th>
                    <th className="pb-3 px-3">Category</th>
                    <th className="pb-3 px-3">Map Position</th>
                    <th className="pb-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {locations.map((loc) => {
                    const isEditing = editingLocId === loc.id;
                    return (
                      <tr key={loc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            {renderLocationIcon(loc.icon, 'w-4 h-4')}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editLocName}
                              onChange={(e) => setEditLocName(e.target.value)}
                              className="px-2 py-1 rounded-lg border border-indigo-500 bg-white dark:bg-slate-800 text-xs font-semibold"
                            />
                          ) : (
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{loc.name}</p>
                              <p className="text-[10px] text-slate-400 truncate max-w-xs">{loc.description}</p>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editLocCategory}
                              onChange={(e) => setEditLocCategory(e.target.value)}
                              className="px-2 py-1 rounded-lg border border-indigo-500 bg-white dark:bg-slate-800 text-xs"
                            />
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                              {loc.category}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-slate-500 text-[11px]">
                          ({Math.round(loc.x_position)}, {Math.round(loc.y_position)})
                        </td>

                        <td className="py-3 px-3 text-right space-x-1">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleUpdateLocation(loc.id)}
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingLocId(null)}
                                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 hover:bg-slate-300"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setEditingLocId(loc.id);
                                  setEditLocName(loc.name);
                                  setEditLocCategory(loc.category);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                title="Edit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteLocation(loc.id, loc.name)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 transition"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PATHWAYS MANAGEMENT */}
      {activeTab === 'pathways' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Pathway Form (4 cols) */}
          <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-indigo-500" />
              <span>Connect Two Buildings</span>
            </h2>

            <form onSubmit={handleCreatePathway} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Building A (Source)
                </label>
                <select
                  value={newSrcId}
                  onChange={(e) => setNewSrcId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {locations.map((loc) => (
                    <option key={`src-${loc.id}`} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Building B (Target)
                </label>
                <select
                  value={newDstId}
                  onChange={(e) => setNewDstId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {locations.map((loc) => (
                    <option key={`dst-${loc.id}`} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Distance (meters) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={newDist}
                  onChange={(e) => setNewDist(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Initial Traffic Level
                </label>
                <select
                  value={newTraffic}
                  onChange={(e) => setNewTraffic(e.target.value as TrafficLevel)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="LOW">LOW (1.0x)</option>
                  <option value="MODERATE">MODERATE (1.5x)</option>
                  <option value="HIGH">HIGH (2.2x)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Pathway Connection</span>
              </button>
            </form>
          </div>

          {/* Pathways Table (8 cols) */}
          <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Graph Edges & Pathway Distance Weights</span>
              <span className="text-xs text-slate-400 font-normal">
                Click pencil to edit distance
              </span>
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px]">
                    <th className="pb-3 px-3">Connection</th>
                    <th className="pb-3 px-3">Distance (m)</th>
                    <th className="pb-3 px-3">Traffic</th>
                    <th className="pb-3 px-3">Status</th>
                    <th className="pb-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pathways.map((p) => {
                    const isEditing = editingPathId === p.id;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                          {p.source_name} ↔ {p.destination_name}
                        </td>

                        <td className="py-3 px-3">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editDist}
                              onChange={(e) => setEditDist(Number(e.target.value))}
                              className="w-20 px-2 py-1 rounded-lg border border-indigo-500 bg-white dark:bg-slate-800 text-xs font-semibold"
                            />
                          ) : (
                            <span className="font-bold text-slate-700 dark:text-slate-300">
                              {p.distance} m
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              p.traffic_level === 'HIGH'
                                ? 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                                : p.traffic_level === 'MODERATE'
                                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                                : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                            }`}
                          >
                            {p.traffic_level}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              p.is_open
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                                : 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                            }`}
                          >
                            {p.is_open ? 'OPEN' : 'CLOSED'}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-right space-x-1">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleUpdatePathway(p.id)}
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingPathId(null)}
                                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 hover:bg-slate-300"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setEditingPathId(p.id);
                                  setEditDist(p.distance);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                title="Edit distance"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeletePathway(p.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 transition"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
