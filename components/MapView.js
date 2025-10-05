import React from 'react';
import { MapPin } from 'lucide-react';

function MapView({ selectedLocation, setSelectedLocation }) {
  const popularLocations = [
    { name: 'İstanbul', lat: 41.0082, lng: 28.9784, temp: 28, risk: 12 },
    { name: 'Antalya', lat: 36.8969, lng: 30.7133, temp: 35, risk: 67 },
    { name: 'Kapadokya', lat: 38.6431, lng: 34.8289, temp: 31, risk: 34 },
  ];

  const getRiskColor = (risk) => {
    if (risk >= 70) return 'text-red-400';
    if (risk >= 40) return 'text-yellow-400';
    return 'text-green-400';
  };

  return (
    <div className="backdrop-blur-xl bg-slate-900/50 border border-blue-500/20 rounded-2xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        <MapPin className="w-6 h-6 text-blue-400" />
        Select Location on Map
      </h3>
      
      {/* Simulated Map */}
      <div className="relative h-96 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl overflow-hidden border border-blue-500/20">
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h60v60H0z' fill='none'/%3E%3Cpath d='M30 0v60M0 30h60' stroke='%233b82f6' stroke-width='0.5' fill='none'/%3E%3C/svg%3E")`
        }} />
        
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-16 h-16 text-blue-400 mx-auto mb-4 animate-bounce" />
            <p className="text-blue-300">Interactive map will load here</p>
            <p className="text-sm text-gray-400 mt-2">Using Leaflet.js integration</p>
          </div>
        </div>

        {selectedLocation && (
          <div className="absolute top-4 left-4 backdrop-blur-xl bg-slate-900/80 border border-blue-500/30 rounded-lg p-3">
            <div className="text-sm text-blue-300">Selected Location</div>
            <div className="font-bold">{selectedLocation.name}</div>
            <div className="text-xs text-gray-400">{selectedLocation.lat.toFixed(2)}, {selectedLocation.lng.toFixed(2)}</div>
          </div>
        )}
      </div>

      {/* Popular Locations */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {popularLocations.map((loc, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedLocation(loc)}
            className={`p-3 rounded-lg backdrop-blur-xl transition-all ${
              selectedLocation?.name === loc.name
                ? 'bg-blue-500/30 border-2 border-blue-400'
                : 'bg-white/5 border border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="font-semibold text-sm">{loc.name}</div>
            <div className={`text-xs ${getRiskColor(loc.risk)}`}>Risk: {loc.risk}%</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default MapView;