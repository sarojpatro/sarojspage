import { useState, useEffect } from "react";

// Served by the Vite nse-proxy plugin — no API key, session handled server-side
const NSE_URL = "/api/nse-index";

export default function StockMarket() {
  const [index, setIndex]       = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchIndex = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(NSE_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      // Find NIFTY 50 in the allIndices response
      const nifty = data.data?.find((i) => i.index === "NIFTY 50");
      if (!nifty) throw new Error("NIFTY 50 not found in response.");

      setIndex({
        price:     nifty.last,
        change:    nifty.variation,
        changePct: nifty.percentChange,
        dayHigh:   nifty.high,
        dayLow:    nifty.low,
        prevClose: nifty.previousClose ?? nifty.open,
        name:      "NIFTY 50",
      });
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message || "Failed to fetch index data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchIndex(); }, []);

  const fmt = (n) =>
    n?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? "—";

  const isUp = index?.change >= 0;

  return (
    <div className="card stock-card">
      <div className="card-header">
        <span className="card-icon">📈</span>
        <h2>NIFTY 50</h2>
        <button className="refresh-btn" onClick={fetchIndex} title="Refresh" disabled={loading}>
          {loading ? "…" : "⟳"}
        </button>
      </div>

      <p className="index-subtitle">NSE · National Stock Exchange of India</p>

      {error && <div className="error-msg">⚠️ {error}</div>}

      {loading && !index && (
        <div className="loader">Fetching live index…</div>
      )}

      {index && (
        <div className="index-display">
          <div className="index-price">₹{fmt(index.price)}</div>
          <div className={`index-change ${isUp ? "up" : "down"}`}>
            {isUp ? "▲" : "▼"} {fmt(Math.abs(index.change))} ({Math.abs(index.changePct).toFixed(2)}%)
          </div>
          <div className="index-meta">
            <span>Prev Close: ₹{fmt(index.prevClose)}</span>
            <span>Day High: ₹{fmt(index.dayHigh)}</span>
            <span>Day Low: ₹{fmt(index.dayLow)}</span>
          </div>
        </div>
      )}

      {lastUpdated && (
        <p className="update-time">
          Data via NSE India · {lastUpdated.toLocaleTimeString("en-IN")}
        </p>
      )}
    </div>
  );
}
