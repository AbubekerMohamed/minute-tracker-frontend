import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ActionItem } from "../../types";

// Fix for default marker icons in Leaflet with Webpack/Vite
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIconRetina from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIconRetina,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapViewProps {
  tasks: ActionItem[];
  onTaskClick?: (task: ActionItem) => void;
}

interface TaskLocation extends ActionItem {
  lat: number;
  lng: number;
}

export const MapView: React.FC<MapViewProps> = ({ tasks, onTaskClick }) => {
  const [locations, setLocations] = useState<TaskLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const geocodeTasks = async () => {
      setLoading(true);
      const results: TaskLocation[] = [];
      
      // Filter tasks that have a location
      const tasksWithLocation = tasks.filter(t => t.location);

      for (const task of tasksWithLocation) {
        try {
          // Simple client-side geocoding using Nominatim (OpenStreetMap)
          // Note: In production, you'd want a proper API key and maybe backend geocoding
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(task.location!)}`
          );
          const data = await response.json();
          
          if (data && data.length > 0) {
            results.push({
              ...task,
              lat: parseFloat(data[0].lat),
              lng: parseFloat(data[0].lon)
            });
          }
        } catch (err) {
          console.error(`Geocoding failed for ${task.location}:`, err);
        }
      }
      
      setLocations(results);
      setLoading(false);
    };

    geocodeTasks();
  }, [tasks]);

  const center: [number, number] = locations.length > 0 
    ? [locations[0].lat, locations[0].lng] 
    : [9.03, 38.74]; // Default to Addis Ababa or somewhere central

  return (
    <div className="h-[600px] w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm relative">
      {loading && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-[var(--theme-surface)]/50 dark:bg-black/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-primary)]"></div>
            <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Geocoding locations...</p>
          </div>
        </div>
      )}

      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={true} 
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {locations.map(loc => (
          <Marker key={loc.id} position={[loc.lat, loc.lng]}>
            <Popup>
              <div className="p-1">
                <h4 className="font-semibold text-sm mb-1">{loc.description}</h4>
                <p className="text-[10px] text-gray-500 mb-2">{loc.location}</p>
                <button 
                  onClick={() => onTaskClick?.(loc)}
                  className="text-[10px] text-[var(--color-primary)] font-semibold hover:underline"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        <MapUpdater center={center} />
      </MapContainer>

      {locations.length === 0 && !loading && (
        <div className="absolute bottom-4 left-4 right-4 z-[1000] bg-slate-50 dark:bg-gray-800 p-3 rounded shadow-lg text-center text-xs text-slate-500 border border-yellow-200">
          No valid locations found to display on map. Ensure tasks have recognizable address names.
        </div>
      )}
    </div>
  );
};

// Component to update map center when locations change
const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
};
