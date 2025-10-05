/*import { useState } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";

// Leaflet default marker ikon düzeltmesi (CDN’li ikonlar)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export default function Dashboard() {
  const [activity, setActivity] = useState("Camping");
  const [date, setDate] = useState("2025-10-22");
  const [overallRisk, setOverallRisk] = useState(8);

  const center = [36.603, 34.308]; // Erdemli civarı
  const quickSpots = [
    { name: "İstanbul", risk: 12 },
    { name: "Antalya", risk: 67 },
    { name: "Kapadokya", risk: 34 },
  ];

  return (
    <>
     
      <section className="grid cols-4">
        <div className="card kpi"><span className="label">Active Users</span><span className="value">12.6K</span></div>
        <div className="card kpi"><span className="label">Analyses Done</span><span className="value">178K</span></div>
        <div className="card kpi"><span className="label">Avg Risk</span><span className="value">34%</span></div>
        <div className="card kpi"><span className="label">AI Accuracy</span><span className="value">94%</span></div>
      </section>


      <section style={{ marginTop: 24 }}>
        <h2 className="section-title">Select Your Activity</h2>
        <div className="activity">
          {["Outdoor Activities", "Hiking", "Beach", "Camping"].map((a) => (
            <button
              key={a}
              onClick={() => setActivity(a)}
              className={`item ${activity === a ? "active" : ""}`}
            >
              {a}
            </button>
          ))}
        </div>
      </section>


      <section className="grid cols-2" style={{ marginTop: 24 }}>
        <div className="card">
          <label className="label">Select Location</label>
          <input className="input" placeholder="Erdemli" defaultValue="Erdemli" />

          <div style={{ marginTop: 12, height: 360 }}>
            <MapContainer center={center} zoom={7} style={{ height: "100%", width: "100%" }}>

              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                         attribution="&copy; OpenStreetMap contributors" />
              <Marker position={center}>
                <Popup>Erdemli</Popup>
              </Marker>
            </MapContainer>
          </div>

          <div className="grid cols-3" style={{ marginTop: 12 }}>
            {quickSpots.map((s) => (
              <div key={s.name} className="panel">
                <div style={{ fontWeight: 700 }}>{s.name}</div>
                <div className="muted">Risk {s.risk}%</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <label className="label">Select Date</label>
          <input className="input" type="date" value={date} onChange={(e)=>setDate(e.target.value)} />
          <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
            <button className="btn primary" style={{ flex: 1 }}
              onClick={() => setOverallRisk(Math.floor(Math.random()*90)+5)}>
              Analyze Risk
            </button>
          </div>
          <div style={{ marginTop: 16 }}>
            <div className="label">Overall Risk</div>
            <span className={`risk ${overallRisk>=60?'bad':overallRisk>=30?'warn':''}`}>
              {overallRisk}%
            </span>
          </div>
        </div>
      </section>

      <section className="grid cols-4" style={{ marginTop: 24 }}>
        <div className="card">🌡️ Too Hot</div>
        <div className="card">🥶 Too Cold</div>
        <div className="card">🌬️ Windy</div>
        <div className="card">💧 Wet</div>
      </section>
    </>
  );
}
*/