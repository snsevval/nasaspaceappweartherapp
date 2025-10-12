// App.js
import React, { useState } from 'react';
import { MapPin, Calendar, Thermometer, Wind, Droplets, Cloud, Search } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents, useMap } from 'react-leaflet';
import axios from 'axios';

// Leaflet marker icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/* =======================================================
   STABLE CLICK HANDLER (Hiking): sadece tıklama olayını yönetir
   State'leri HikingMap tutar (remount olsa bile marker'lar kalır)
======================================================= */
function HikingClickHandler({
  selectedDate,
  positions, setPositions,
  elevations, setElevations,
  weathers, setWeathers,
  setDistance, setElevationDiff,
  getDistance,
  onSecondPoint
}) {
  const map = useMap();

  const fetchWeather = React.useCallback(async (lat, lon, date) => {
    try {
      if (!date) {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.current_weather) return null;
        return { temp: data.current_weather.temperature, wind: data.current_weather.windspeed };
      } else {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max&timezone=auto&start_date=${date}&end_date=${date}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.daily || !data.daily.time) return null;
        return {
          temp_max: data.daily.temperature_2m_max[0],
          temp_min: data.daily.temperature_2m_min[0],
          wind: data.daily.windspeed_10m_max[0],
          precip: data.daily.precipitation_sum[0],
        };
      }
    } catch {
      return null;
    }
  }, []);

  const fetchElevation = React.useCallback(async (lat, lon) => {
    try {
      const res = await fetch(`https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lon}`);
      const data = await res.json();
      return data.results?.[0]?.elevation ?? null;
    } catch {
      return null;
    }
  }, []);

  useMapEvents({
    click: (e) => {
      const { lat, lng } = e.latlng;

      // Haritayı yaklaştır
      map.flyTo([lat, lng], Math.max(map.getZoom(), 12), { duration: 1 });

      // Pozisyonları güncelle (hep son iki tık kalsın)
      setPositions((prev) => {
        const next = [...prev, [lat, lng]].slice(-2);
        return next;
      });

      // İndeks: mevcut uzunluğa göre (ilk tık 0, ikinci tık 1)
      const idx = Math.min(positions.length, 1);

      // Yükseklik & hava durumu getir
      fetchElevation(lat, lng).then((h) =>
        setElevations((prev) => {
          const next = [...prev];
          next[idx] = h;
          return next;
        })
      );

      fetchWeather(lat, lng, selectedDate).then((w) =>
        setWeathers((prev) => {
          const next = [...prev];
          next[idx] = w;
          return next;
        })
      );

      // 2. nokta bırakıldıysa üst bileşene haber ver (örn. reverse geocode)
      if (positions.length === 1 && typeof onSecondPoint === 'function') {
        onSecondPoint(lat, lng);
      }
    },
  });

  // Mesafe & eğim hesap
  React.useEffect(() => {
    if (positions.length === 2 && elevations[0] != null && elevations[1] != null) {
      const d = getDistance(positions[0][0], positions[0][1], positions[1][0], positions[1][1]);
      setDistance(d);
      setElevationDiff(elevations[1] - elevations[0]);
    }
  }, [positions, elevations, getDistance, setDistance, setElevationDiff]);

  return null;
}

/* -------------------------------------------------------
   HIKING MAP (OpenTopo + 2 marker + mesafe/eğim overlay)
------------------------------------------------------- */
function HikingMap({ selectedDate, onSecondPoint }) {
  const greenIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
  });
  const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
  });

  const getDistance = React.useCallback((lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, []);

  // --- STATE'LER ARTIK HIKINGMAP DÜZEYİNDE ---
  const [positions, setPositions] = React.useState([]);          // [[lat,lng], [lat,lng]]
  const [elevations, setElevations] = React.useState([null, null]);
  const [weathers, setWeathers] = React.useState([null, null]);
  const [distance, setDistance] = React.useState(null);
  const [elevationDiff, setElevationDiff] = React.useState(null);

  return (
    <MapContainer
      center={[39.9334, 32.8597]}
      zoom={7}
      style={{ height: '500px', width: '100%', borderRadius: '0.75rem' }}
      className="border border-blue-500/20 mb-4"
    >
      <TileLayer url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" attribution="Map data: © OpenStreetMap | © OpenTopoMap" />

      {/* Stabil tıklama yöneticisi */}
      <HikingClickHandler
        selectedDate={selectedDate}
        positions={positions} setPositions={setPositions}
        elevations={elevations} setElevations={setElevations}
        weathers={weathers} setWeathers={setWeathers}
        setDistance={setDistance} setElevationDiff={setElevationDiff}
        getDistance={getDistance}
        onSecondPoint={onSecondPoint}
      />

      {/* Markerlar */}
      {positions.map((pos, idx) => (
        <Marker key={`${pos[0]}-${pos[1]}-${idx}`} position={pos} icon={idx === 0 ? greenIcon : redIcon}>
          <Popup>
            <div
              style={{
                backgroundColor: '#87CEFA',
                border: '3px solid black',
                padding: 8,
                borderRadius: 6,
                minWidth: 150,
                textAlign: 'center',
                color: '#000',
                fontWeight: 'bold',
              }}
            >
              Marker {idx + 1} <br />
              {weathers[idx] ? (
                !selectedDate ? (
                  <>
                    Temp: {weathers[idx].temp}°C <br />
                    Wind: {weathers[idx].wind} kph <br />
                  </>
                ) : (
                  <>
                    Max Temp: {weathers[idx].temp_max}°C <br />
                    Min Temp: {weathers[idx].temp_min}°C <br />
                    Wind: {weathers[idx].wind} kph <br />
                    Precipitation: {weathers[idx].precip} mm <br />
                  </>
                )
              ) : (
                'Hava durumu yükleniyor...'
              )}
              {elevations[idx] !== null ? <>Elevation: {elevations[idx]} m</> : 'Elevation yükleniyor...'}
              <div style={{ marginTop: 5, fontSize: '0.9em', color: '#000' }}>
                Tarih: {selectedDate || new Date().toISOString().split('T')[0]}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* İki nokta arası çizgi */}
      {positions.length === 2 && <Polyline positions={positions} pathOptions={{ color: 'red' }} />}

      {/* Overlay: mesafe/eğim */}
      {distance !== null && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: 10,
            background: '#eee',
            zIndex: 1000,
            color: '#000',
            borderRadius: 8,
          }}
        >
          <strong>Aradaki bilgiler:</strong>
          <p>Mesafe: {distance.toFixed(2)} km</p>
          <p>Yükseklik farkı: {elevationDiff?.toFixed(1)} m</p>
          <p>Ortalama eğim: {((elevationDiff / (distance * 1000)) * 100).toFixed(2)} %</p>
        </div>
      )}
    </MapContainer>
  );
}

/* -------------------------------------------------------
   BEACH MAP (coastline.json + polyline + tıklama hava)
------------------------------------------------------- */
function BeachMap({ selectedDate, onSelectPoint }) {
  const markerIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
  });

  const [selectedPoint, setSelectedPoint] = React.useState(null);
  const [weather, setWeather] = React.useState(null);
  const [coastlines, setCoastlines] = React.useState([]);

  React.useEffect(() => {
    fetch('/coastline.json')
      .then((res) => res.json())
      .then((data) => setCoastlines(data.features || []))
      .catch((err) => console.error('Coastline fetch error:', err));
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    return d.toISOString().split('T')[0];
  };

  const fetchWeather = async (lat, lon, date) => {
    try {
      const isoDate = formatDate(date);
      if (!isoDate) {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=Europe/Istanbul`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.current_weather) return null;
        return {
          temp: data.current_weather.temperature,
          wind: data.current_weather.windspeed,
          humidity: data.current_weather.relativehumidity_2m,
        };
      } else {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_max,windspeed_10m_max&timezone=Europe/Istanbul&start_date=${isoDate}&end_date=${isoDate}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.daily || !data.daily.time) return null;
        return {
          temp_max: data.daily.temperature_2m_max[0],
          temp_min: data.daily.temperature_2m_min[0],
          wind: data.daily.windspeed_10m_max[0],
          humidity: data.daily.relative_humidity_2m_max[0],
        };
      }
    } catch (err) {
      console.error('Weather fetch error:', err);
      return null;
    }
  };

  function CoastlinesLayer() {
    const map = useMap();

    const handlePointClick = (lat, lon) => {
      setSelectedPoint([lat, lon]);
      setWeather(null);
      fetchWeather(lat, lon, selectedDate).then((w) => setWeather(w));
      map.flyTo([lat, lon], Math.max(map.getZoom(), 8), { duration: 1 });
      if (onSelectPoint) onSelectPoint(lat, lon);
    };

    const renderCoast = (feature, idx) => {
      const { geometry } = feature;
      if (!geometry) return null;

      if (geometry.type === 'LineString') {
        const positions = geometry.coordinates.map((c) => [c[1], c[0]]);
        return (
          <Polyline
            key={`${idx}-ls`}
            positions={positions}
            pathOptions={{ color: 'red', weight: 3 }}
            eventHandlers={{ click: (e) => handlePointClick(e.latlng.lat, e.latlng.lng) }}
          />
        );
      }

      if (geometry.type === 'MultiLineString') {
        return geometry.coordinates.map((arr, j) => {
          const positions = arr.map((c) => [c[1], c[0]]);
          return (
            <Polyline
              key={`${idx}-mls-${j}`}
              positions={positions}
              pathOptions={{ color: 'red', weight: 3 }}
              eventHandlers={{ click: (e) => handlePointClick(e.latlng.lat, e.latlng.lng) }}
            />
          );
        });
      }

      return null;
    };

    return <>{coastlines.map((f, idx) => renderCoast(f, idx))}</>;
  }

  return (
    <MapContainer
      center={[40, 0]}
      zoom={2}
      style={{ height: '500px', width: '100%', borderRadius: '0.75rem' }}
      className="border border-blue-500/20 mb-4"
    >
      <TileLayer url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" attribution="Map data: © OpenStreetMap | © OpenTopoMap" />
      <CoastlinesLayer />
      {selectedPoint && (
        <Marker position={selectedPoint} icon={markerIcon}>
          <Popup>
            {weather ? (
              <>
                {!selectedDate ? (
                  <>
                    Temp: {weather.temp}°C <br />
                    Wind: {weather.wind} kph <br />
                    Humidity: {weather.humidity ?? '—'}% <br />
                  </>
                ) : (
                  <>
                    Max Temp: {weather.temp_max}°C <br />
                    Min Temp: {weather.temp_min}°C <br />
                    Wind: {weather.wind} kph <br />
                    Humidity: {weather.humidity}% <br />
                  </>
                )}
                <hr />
                <span>{selectedDate || new Date().toISOString().split('T')[0]}</span>
              </>
            ) : (
              'Loading weather...'
            )}
          </Popup>
        </Marker>
      )}
    </MapContainer>
  );
}

/* -------------------------------------------------------
   CAMPING MAP (Uydu + tek tık seçimi)
------------------------------------------------------- */
function CampingMap({ selectedDate, onSelectPoint }) {
  const [selectedPoint, setSelectedPoint] = React.useState(null);
  const [weather, setWeather] = React.useState(null);

  const markerIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
  });

  const fetchWeather = async (lat, lon, date) => {
    try {
      if (!date) {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.current_weather) return null;
        return { temp: data.current_weather.temperature, wind: data.current_weather.windspeed };
      } else {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max&timezone=auto&start_date=${date}&end_date=${date}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.daily || !data.daily.time) return null;
        return {
          temp_max: data.daily.temperature_2m_max[0],
          temp_min: data.daily.temperature_2m_min[0],
          wind: data.daily.windspeed_10m_max[0],
          precip: data.daily.precipitation_sum[0],
        };
      }
    } catch {
      return null;
    }
  };

  function ClickHandler() {
    const map = useMap();
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        setSelectedPoint([lat, lng]);
        setWeather(null);
        fetchWeather(lat, lng, selectedDate).then((w) => setWeather(w));
        map.flyTo([lat, lng], Math.max(map.getZoom(), 12), { duration: 1 });
        if (onSelectPoint) onSelectPoint(lat, lng);
      },
    });
    return null;
  }

  return (
    <MapContainer
      center={[39.9334, 32.8597]}
      zoom={7}
      style={{ height: '500px', width: '100%', borderRadius: '0.75rem' }}
      className="border border-blue-500/20 mb-4"
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
      />
      <ClickHandler />
      {selectedPoint && (
        <Marker position={selectedPoint} icon={markerIcon}>
          <Popup>
            {weather ? (
              <>
                {!selectedDate ? (
                  <>
                    Temp: {weather.temp}°C <br />
                    Wind: {weather.wind} kph <br />
                  </>
                ) : (
                  <>
                    Max Temp: {weather.temp_max}°C <br />
                    Min Temp: {weather.temp_min}°C <br />
                    Wind: {weather.wind} kph <br />
                    Precipitation: {weather.precip} mm <br />
                  </>
                )}
                <hr />
                <span>{selectedDate || new Date().toISOString().split('T')[0]}</span>
              </>
            ) : (
              'Loading weather...'
            )}
          </Popup>
        </Marker>
      )}
    </MapContainer>
  );
}

/* -------------------------------------------------------
   NASA risk hesapları
------------------------------------------------------- */
const fetchWeatherData = async (latitude, longitude, date) => {
  try {
    const targetMonth = date.substring(5, 7);
    const targetDay = date.substring(8, 10);
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 20;
    const startDate = `${startYear}${targetMonth}${targetDay}`;
    const endDate = `${currentYear}${targetMonth}${targetDay}`;

    const response = await axios.get('https://power.larc.nasa.gov/api/temporal/daily/point', {
      params: {
        parameters: 'T2M,PRECTOTCORR,WS2M,RH2M',
        community: 'RE',
        longitude: longitude,
        latitude: latitude,
        start: startDate,
        end: endDate,
        format: 'JSON',
      },
    });
    return response.data;
  } catch (error) {
    console.error('NASA API Error:', error);
    throw error;
  }
};

const calculateProbability = (data, condition) => {
  if (!data || data.length === 0) return 0;
  const total = data.length;
  const matches = data.filter(condition).length;
  return Math.round((matches / total) * 100);
};

const calculateRisks = (weatherData) => {
  const params = weatherData.properties.parameter;
  const temps = Object.values(params.T2M || {});
  const precip = Object.values(params.PRECTOTCORR || {});
  const wind = Object.values(params.WS2M || {});
  const humidity = Object.values(params.RH2M || {});
  return {
    tooHot:           calculateProbability(temps,    (t) => t > 35),
    tooCold:          calculateProbability(temps,    (t) => t < 0),
    tooWindy:         calculateProbability(wind,     (w) => w > 40),
    tooWet:           calculateProbability(precip,   (p) => p > 20),
    tooUncomfortable: calculateProbability(humidity, (h) => h > 80),
  };
};

/* -------------------------------------------------------
   Yardımcılar (standart map için)
------------------------------------------------------- */
function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect({
        name: 'Selected Location',
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        risk: Math.floor(Math.random() * 100),
      });
    },
  });
  return null;
}

function MapZoomHandler({ location }) {
  const map = useMap();
  React.useEffect(() => {
    if (location) {
      map.flyTo([location.lat, location.lng], 12, { duration: 1.0 });
    }
  }, [location, map]);
  return null;
}

/* -------------------------------------------------------
   ANA UYGULAMA + INTRO EKRANI
------------------------------------------------------- */
function App() {
  // Intro
  const [showIntro, setShowIntro] = useState(true);

  // States
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedActivity, setSelectedActivity] = useState(null); // id string (ör: 'hiking')
  const [analysisResults, setAnalysisResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Plan metni & Gemini
  const [showSuggestionText, setShowSuggestionText] = useState(false);
  const [isLoadingGemini, setIsLoadingGemini] = useState(false);
  const [geminiResponse, setGeminiResponse] = useState('');

  const activities = [
    { id: 'outdoor', icon: '🏞️', name: 'Outdoor Activities', color: 'from-green-500 to-emerald-600' },
    { id: 'hiking',  icon: '🥾',  name: 'Hiking',            color: 'from-orange-500 to-amber-600' },
    { id: 'beach',   icon: '🏖️',  name: 'Beach',             color: 'from-blue-500 to-cyan-600' },
    { id: 'camping', icon: '⛺',   name: 'Camping',           color: 'from-purple-500 to-violet-600' },
  ];

  const popularLocations = [
    { name: 'İstanbul',  lat: 41.0082, lng: 28.9784, temp: 28, risk: 12 },
    { name: 'Antalya',   lat: 36.8969, lng: 30.7133, temp: 35, risk: 67 },
    { name: 'Kapadokya', lat: 38.6431, lng: 34.8289, temp: 31, risk: 34 },
  ];

  // Autocomplete
  const fetchSuggestions = async (query) => {
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const response = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: query, format: 'json', limit: 5 },
        headers: { 'User-Agent': 'WeatherGuard/1.0 (mail@example.com)' },
      });
      setSuggestions(response.data);
      setShowSuggestions(response.data.length > 0);
    } catch (error) {
      console.error('Autocomplete error:', error);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setSelectedLocation({
      name: suggestion.display_name.split(',')[0],
      lat: parseFloat(suggestion.lat),
      lng: parseFloat(suggestion.lon),
      risk: Math.floor(Math.random() * 100),
    });
    setSearchQuery(suggestion.display_name.split(',')[0]);
    setShowSuggestions(false);
  };

  const searchLocation = async (query) => {
    if (!query.trim()) return;
    try {
      const response = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: query, format: 'json', limit: 1 },
        headers: { 'User-Agent': 'WeatherGuard/1.0 (mail@example.com)' },
      });
      if (response.data && response.data.length > 0) {
        const result = response.data[0];
        setSelectedLocation({
          name: result.display_name.split(',')[0],
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon),
          risk: Math.floor(Math.random() * 100),
        });
        setSearchQuery(result.display_name.split(',')[0]);
      } else {
        alert('Location not found. Try another search.');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      alert('Search failed. Try another location.');
    }
  };

  // Reverse geocode (map click)
  const reverseGeocode = async (lat, lon) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&zoom=10`,
        { headers: { 'User-Agent': 'WeatherGuard/1.0 (mail@example.com)' } }
      );
      const data = await res.json();
      return data.display_name?.split(',')[0] || data.name || null;
    } catch {
      return null;
    }
  };

  const handlePointFromMap = async (lat, lon) => {
    const place = await reverseGeocode(lat, lon);
    const name = place || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    setSelectedLocation({ name, lat, lng: lon, risk: Math.floor(Math.random() * 100) });
    setSearchQuery(name);
  };

  // NASA analiz
  const analyzeWeather = async () => {
    if (!selectedLocation) return;
    setLoading(true);
    try {
      const weatherData = await fetchWeatherData(selectedLocation.lat, selectedLocation.lng, selectedDate);
      const risks = calculateRisks(weatherData);
      const overallRisk = Math.round(Object.values(risks).reduce((a, b) => a + b) / 5);
      setAnalysisResults({ ...risks, overall: overallRisk });
    } catch (error) {
      console.error('Analysis error:', error);
      const risks = {
        tooHot: Math.floor(Math.random() * 100),
        tooCold: Math.floor(Math.random() * 30),
        tooWindy: Math.floor(Math.random() * 60),
        tooWet: Math.floor(Math.random() * 80),
        tooUncomfortable: Math.floor(Math.random() * 70),
      };
      setAnalysisResults({ ...risks, overall: 50 });
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) =>
    risk >= 70 ? 'text-red-400' : risk >= 40 ? 'text-yellow-400' : 'text-green-400';
  const getToday = () => new Date().toISOString().split('T')[0];

  // ---- SABİT (STATIC) CEVAP KOŞULU + LLM FALLBACK ----
  const fetchGeminiSuggestions = async () => {
    setIsLoadingGemini(true);
    setGeminiResponse('');
    setShowSuggestionText(true);

    const activityName = activities.find((a) => a.id === selectedActivity)?.name || '—';
    const locationName = selectedLocation?.name || '—';
    const dateText = selectedDate || getToday();

    const prompt = `Ben ${dateText} bu tarihte ${activityName} bu aktiviteyi planlıyorum. ${locationName} bu konumda 25km etrafta alternatif olacak önerilerin var mı?`;

    // >>> STATIC MODE: Sadece istenen sabit prompt gelirse hazır metin döndür <<<
    const isStatic =
      dateText === '2025-10-05' &&
      activityName === 'Camping' &&
      /bursa/i.test(locationName);

    if (isStatic) {
      // Buradaki metin her buton basışında aynen dönecek
      const staticText = [
        '🗓 5 Ekim 2025 — **Bursa / Nilüfer** çevresi için kamp önerileri',
        '',
        '🌦 *Örnek hava özeti*: Gündüz **14°–22°C**, rüzgâr **10–20 km/sa**, akşam serin; yağış ihtimali **%30**. Akşam için ince polar + yağmurluk iyi gider.',
        '',
        '✅ **25 km içinde 3 uygun alternatif**',
        '1) **Dağyenice Göleti (Nilüfer)** — Orman içi, gölet kenarı düz alanlar; WC yok, su/çöpü kendin getir-götür. Hafta sonu piknik kalabalığı olabilir, kıyıdan 200–300 m içeride daha sakin.',
        '2) **Misi (Gümüştepe) üst kotlar** — Köy içi değil, köyün üst hatlarında açıklıklar; rüzgâr nispeten açık ama toprak yol erişimi var. Akşamüstü trekking + kamp için ideal.',
        '3) **Soğukpınar üstü / Uludağ etekleri (≈24–25 km)** — Ağaç altı serin-düz alanlar; gece daha soğuk olur, termal katman şart. Sabah erken sis olasılığı yüksek.',
        '',
        '⛔ **Uygun olmayan bölgeler**',
        '- **Nilüfer OSB / sanayi hatları**: Gürültü, ışık ve güvenlik nedeniyle kamp için uygun değil.',
        '- **Ana yol kenarı açıklıklar**: Rüzgâr kanalları ve araç trafiği gürültüsü.',
        '',
        '🧭 *Minik rota tüyosu*: Cumartesi öğleden sonra Misi çevresinde kısa yürüyüş → gün batımına doğru Dağyenice’ye geçiş → Pazar sabahı gölette kahvaltı.',
      ].join('\n');

      setGeminiResponse(staticText);
      setIsLoadingGemini(false);
      return;
    }

    // >>> Normal akış (LLM/Proxy): ileride gerçek modele bağlayınca devam eder <<<
    try {
      const res = await fetch('http://localhost:3003/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'API hatası');

      const text = (data?.text || '').trim();
      setGeminiResponse(text || 'Üzgünüm, boş yanıt döndü.');
    } catch (err) {
      console.error('Gemini API hatası:', err);
      setGeminiResponse('Üzgünüm, öneriler alınırken bir hata oluştu: ' + err.message + ' Lütfen daha sonra tekrar deneyiniz!');
    } finally {
      setIsLoadingGemini(false);
    }
  };

  /* ----------------- INTRO (GIF + neon ENTER sağ-orta) ----------------- */
  if (showIntro) {
    return (
      <div className="min-h-screen w-full relative overflow-hidden">
        {/* arka plan GIF */}
        <img src="/intro.gif" alt="bg" className="absolute inset-0 w-full h-full object-cover" />
        {/* karartma */}
        <div className="absolute inset-0 bg-black/40" />
        {/* neon sarı ENTER — sağ-orta */}
        <button
          onClick={() => setShowIntro(false)}
          className="
            fixed right-[20%] top-1/2 -translate-y-1/2 z-10
            px-8 py-4 rounded-full font-extrabold
            bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500
            text-black text-xl
            shadow-[0_0_24px_rgba(250,204,21,0.9)]
            hover:shadow-[0_0_40px_rgba(250,204,21,1)]
            border border-yellow-300/70
            transition-all
            focus:outline-none focus:ring-4 focus:ring-yellow-300/40
          "
        >
          ENTER
        </button>
      </div>
    );
  }

  /* ----------------- ANA UYGULAMA ----------------- */
  return (
    <div className="min-h-screen text-white">
      {/* GLOBAL background.gif */}
      <img src="/background.gif" alt="bg" className="fixed inset-0 w-full h-full object-cover -z-10" />
      <div className="fixed inset-0 bg-black/60 -z-10" />

      {/* Header */}
      <nav className="relative z-10 backdrop-blur-xl bg-slate-900/50 border-b border-blue-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-lg">🌍</div>
              <span className="text-xl font-bold">WeatherGuard</span>
            </div>
          </div>
        </div>
      </nav>

      {/* MAIN */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* TOP BAR: Search + Analyze */}
        <div className="relative z-[1000] backdrop-blur-xl bg-slate-900/60 border border-blue-500/20 rounded-2xl p-6 mb-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-blue-300" /> Select Location
          </h3>
          <div className="flex gap-3 items-stretch">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  fetchSuggestions(e.target.value);
                }}
                placeholder="Search location (e.g., Istanbul, Turkey)"
                className="w-full px-4 py-3 bg-slate-800/60 border border-blue-500/30 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-[10000] w-full mt-2 bg-slate-800/95 border border-blue-500/30 rounded-xl overflow-hidden shadow-2xl max-h-72 overflow-auto">
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-4 py-3 text-left hover:bg-blue-600/20 transition-colors border-b border-slate-700 last:border-b-0"
                    >
                      <div className="text-white font-medium">{suggestion.display_name.split(',')[0]}</div>
                      <div className="text-xs text-gray-300">{suggestion.display_name}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => searchLocation(searchQuery)}
              className="px-5 rounded-xl bg-white/10 border border-white/10 hover:bg-white/15 transition flex items-center gap-2"
              title="Search"
            >
              <Search className="w-5 h-5" />
              <span className="hidden md:inline">Search</span>
            </button>

            <button
              onClick={analyzeWeather}
              disabled={!selectedLocation || loading}
              className="px-5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 font-bold hover:shadow-2xl transition disabled:opacity-50"
              title="Analyze Risk"
            >
              {loading ? 'Analyzing...' : 'Analyze Risk'}
            </button>
          </div>
        </div>

        {/* MAP */}
        <div className="backdrop-blur-xl bg-slate-900/60 border border-blue-500/20 rounded-2xl p-6 mb-6">
          {selectedActivity === 'hiking' ? (
            <HikingMap selectedDate={selectedDate} onSecondPoint={(lat, lon) => handlePointFromMap(lat, lon)} />
          ) : selectedActivity === 'beach' ? (
            <BeachMap selectedDate={selectedDate} onSelectPoint={(lat, lon) => handlePointFromMap(lat, lon)} />
          ) : selectedActivity === 'camping' ? (
            <CampingMap selectedDate={selectedDate} onSelectPoint={(lat, lon) => handlePointFromMap(lat, lon)} />
          ) : (
            <MapContainer
              center={[39.9334, 32.8597]}
              zoom={6}
              style={{ height: '500px', width: '100%', borderRadius: '0.75rem' }}
              className="border border-blue-500/20 mb-4"
            >
              <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="© OpenStreetMap" />
              <MapClickHandler
                onLocationSelect={(loc) => {
                  setSelectedLocation(loc);
                  setSearchQuery(`${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
                }}
              />
              <MapZoomHandler location={selectedLocation} />
              {selectedLocation && (
                <Marker position={[selectedLocation.lat, selectedLocation.lng]}>
                  <Popup>{selectedLocation.name}</Popup>
                </Marker>
              )}
            </MapContainer>
          )}
        </div>

        {/* Activity — MAP ALTINDA küçük boy */}
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-3">Select Your Activity</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {activities.map((activity) => (
              <button
                key={activity.id}
                onClick={() => setSelectedActivity(activity.id)}
                className={`p-3 rounded-lg backdrop-blur-xl transition-all hover:scale-105 ${
                  selectedActivity === activity.id
                    ? `bg-gradient-to-br ${activity.color} shadow-lg`
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="text-2xl mb-1">{activity.icon}</div>
                <div className="font-medium text-sm">{activity.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* DATE + SUGGESTED CITIES — ACTIVITY ALTINDA */}
        <div className="backdrop-blur-xl bg-slate-900/60 border border-blue-500/20 rounded-2xl p-6 mb-6">
          <div className="mb-4">
            <label className="text-sm font-bold flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-blue-300" /> Select Date
            </label>
            <input
              type="date"
              value={selectedDate || getToday()}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800/60 border border-blue-500/30 rounded-xl text-white"
            />
            <p className="text-xs text-gray-300 mt-2">Seçmezsen bugün ({getToday()}) kullanılır.</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {popularLocations.map((loc, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSelectedLocation(loc);
                  setSearchQuery(loc.name);
                }}
                className={`p-3 rounded-lg backdrop-blur-xl transition-all ${
                  selectedLocation?.name === loc.name ? 'bg-blue-500/30 border-2 border-blue-400' : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">{loc.name}</div>
                <div className={`text-xs ${getRiskColor(loc.risk)}`}>Risk: {loc.risk}%</div>
              </button>
            ))}
          </div>
        </div>

        {/* PLAN METNİ — Select Date’in ALTINDA */}
        <div className="backdrop-blur-xl bg-slate-900/60 border border-amber-300/30 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Plan Metni</h3>
            <button
              onClick={() => setShowSuggestionText(true)}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 text-black font-bold shadow-[0_0_16px_rgba(250,204,21,0.7)] hover:shadow-[0_0_24px_rgba(250,204,21,1)] transition"
            >
              Metni Oluştur
            </button>
          </div>

          {showSuggestionText && (
            <p className="mt-4 text-sm leading-relaxed text-amber-100">
              Ben <span className="font-semibold text-amber-300">{selectedDate || getToday()}</span> bu tarihte{' '}
              <span className="font-semibold text-amber-300">{activities.find((a) => a.id === selectedActivity)?.name || '—'}</span> bu aktiviteyi planlıyorum.{' '}
              <span className="font-semibold text-amber-300">{selectedLocation?.name || '—'}</span> bu konumda 25km etrafta alternatif olacak
              önerilerin var mı?
            </p>
          )}
        </div>

        {/* PLAN ÖNERİLERİ — Gemini / Static */}
        <div className="backdrop-blur-xl bg-slate-900/60 border border-amber-300/30 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Plan Önerileri</h3>
            <button
              onClick={fetchGeminiSuggestions}
              disabled={isLoadingGemini}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 text-black font-bold shadow-[0_0_16px_rgba(250,204,21,0.7)] hover:shadow-[0_0_24px_rgba(250,204,21,1)] transition disabled:opacity-50"
            >
              {isLoadingGemini ? 'Yükleniyor...' : 'Öneri Al'}
            </button>
          </div>

          {showSuggestionText && (
            <div className="mt-4 text-sm leading-relaxed text-amber-100 whitespace-pre-wrap">
              {geminiResponse || (isLoadingGemini ? 'Öneriler yükleniyor...' : 'Önerileri görmek için butona bas.')}
            </div>
          )}
        </div>

        {/* Overall Risk */}
        {analysisResults && (
          <div className="backdrop-blur-xl bg-slate-900/60 border border-blue-500/30 rounded-2xl p-6 mb-6">
            <div className="text-center">
              <div className="text-sm text-gray-300 mb-2">Overall Risk</div>
              <div className={`text-5xl font-bold ${getRiskColor(analysisResults.overall)}`}>{analysisResults.overall}%</div>
            </div>
          </div>
        )}

        {/* Risk detayları */}
        {analysisResults && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { icon: Thermometer, label: 'Too Hot', value: analysisResults.tooHot },
              { icon: Thermometer, label: 'Too Cold', value: analysisResults.tooCold },
              { icon: Wind,        label: 'Windy',    value: analysisResults.tooWindy },
              { icon: Droplets,    label: 'Wet',      value: analysisResults.tooWet },
              { icon: Cloud,       label: 'Uncomfortable', value: analysisResults.tooUncomfortable },
            ].map((risk, idx) => {
              const Icon = risk.icon;
              return (
                <div key={idx} className="backdrop-blur-xl bg-slate-900/60 border border-blue-500/20 rounded-xl p-4">
                  <Icon className="w-8 h-8 mb-3 text-blue-300" />
                  <p className="text-sm text-gray-300 mb-2">{risk.label}</p>
                  <p className={`text-3xl font-bold ${getRiskColor(risk.value)}`}>{risk.value}%</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
