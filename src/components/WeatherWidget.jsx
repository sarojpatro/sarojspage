import { useState, useEffect } from "react";

const API_KEY = "3b4285a0a9ebf38d9344fee44d44df3b"; // Replace with your key from openweathermap.org

const iconMap = {
  "01d": "☀️", "01n": "🌙", "02d": "⛅", "02n": "⛅",
  "03d": "☁️", "03n": "☁️", "04d": "☁️", "04n": "☁️",
  "09d": "🌧️", "09n": "🌧️", "10d": "🌦️", "10n": "🌧️",
  "11d": "⛈️", "11n": "⛈️", "13d": "❄️", "13n": "❄️",
  "50d": "🌫️", "50n": "🌫️",
};

// HTML/CSS column chart — no SVG rendering quirks
function TempChart({ points }) {
  if (!points || points.length < 2) return null;
  const temps = points.map((p) => p.temp);
  const min = Math.min(...temps) - 1;
  const max = Math.max(...temps) + 1;
  const range = max - min;

  return (
    <div className="temp-chart-wrap">
      <p className="temp-chart-title">Next 24h forecast</p>
      <div className="temp-chart-cols">
        {points.map((p, i) => {
          const heightPct = ((p.temp - min) / range) * 100;
          return (
            <div key={i} className="temp-col">
              <span className="temp-col-val">{p.temp}°</span>
              <div className="temp-col-bar-track">
                <div className="temp-col-bar" style={{ height: `${heightPct}%` }} />
              </div>
              <span className="temp-col-label">{p.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function WeatherWidget() {
  const [weather, setWeather]   = useState(null);
  const [forecast, setForecast] = useState(null);
  const [city, setCity]         = useState("Chennai");
  const [input, setInput]       = useState("Chennai");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);

  const fetchWeather = async (cityName) => {
    if (API_KEY === "YOUR_OPENWEATHERMAP_API_KEY") {
      setWeather({
        city: "Chennai", country: "IN", temp: 32, feels_like: 36,
        description: "Partly Cloudy", humidity: 72, wind: 14, icon: "⛅", demo: true,
      });
      // Demo sparkline — 8 × 3h slots for a full day
      setForecast([
        { label: "12a", temp: 28 }, { label: "3a", temp: 27 }, { label: "6a", temp: 27 },
        { label: "9a", temp: 30 }, { label: "12p", temp: 34 }, { label: "3p", temp: 35 },
        { label: "6p", temp: 33 }, { label: "9p", temp: 31 },
      ]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [weatherRes, forecastRes] = await Promise.all([
        fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`),
        fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric&cnt=16`),
      ]);
      const data = await weatherRes.json();
      if (!weatherRes.ok) {
        if (weatherRes.status === 401) throw new Error("API key not yet active — please wait up to 2 hours after creating it");
        if (weatherRes.status === 404) throw new Error("City not found — try a different spelling");
        throw new Error(data.message || "Something went wrong");
      }
      setWeather({
        city: data.name,
        country: data.sys.country,
        temp: Math.round(data.main.temp),
        feels_like: Math.round(data.main.feels_like),
        description: data.weather[0].description.replace(/\b\w/g, (c) => c.toUpperCase()),
        humidity: data.main.humidity,
        wind: Math.round(data.wind.speed * 3.6),
        icon: iconMap[data.weather[0].icon] || "🌡️",
        demo: false,
      });

      if (forecastRes.ok) {
        const fData = await forecastRes.json();
        // Show all slots from now until midnight of next day (local time)
        const now = new Date();
        const tomorrowMidnight = new Date(
          now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0
        );
        const points = fData.list
          .filter((item) => {
            const t = item.dt * 1000;
            return t >= now.getTime() && t <= tomorrowMidnight.getTime();
          })
          .map((item) => {
            const d = new Date(item.dt * 1000);
            const h = d.getHours();
            const label = h === 0 ? "12a" : h === 12 ? "12p" : h < 12 ? `${h}a` : `${h - 12}p`;
            return { label, temp: Math.round(item.main.temp) };
          });
        setForecast(points.length >= 2 ? points : fData.list.slice(0, 8).map((item) => {
          const d = new Date(item.dt * 1000);
          const h = d.getHours();
          const label = h === 0 ? "12a" : h === 12 ? "12p" : h < 12 ? `${h}a` : `${h - 12}p`;
          return { label, temp: Math.round(item.main.temp) };
        }));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(city);
    const timer = setInterval(() => fetchWeather(city), 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, [city]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (input.trim()) setCity(input.trim());
  };

  return (
    <div className="card weather-card">
      <div className="card-header">
        <span className="card-icon">🌤</span>
        <h2>Weather</h2>
      </div>

      <form className="search-form" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Enter city..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="search-input"
        />
        <button type="submit" className="search-btn">Search</button>
      </form>

      {weather?.demo && (
        <p className="demo-notice">
          📌 Demo data — add your <a href="https://openweathermap.org/api" target="_blank" rel="noreferrer">OpenWeatherMap API key</a> in <code>WeatherWidget.jsx</code>
        </p>
      )}

      {loading && <div className="loader">Fetching weather…</div>}
      {error && <div className="error-msg">⚠️ {error}</div>}

      {weather && !loading && (
        <div className="weather-body">
          <div className="weather-main">
            <span className="weather-icon">{weather.icon}</span>
            <div>
              <h3 className="weather-city">{weather.city}, {weather.country}</h3>
              <p className="weather-desc">{weather.description}</p>
            </div>
          </div>
          <div className="weather-temp">{weather.temp}°C</div>
          <div className="weather-stats">
            <div className="stat">
              <span className="stat-label">Feels Like</span>
              <span className="stat-value">{weather.feels_like}°C</span>
            </div>
            <div className="stat">
              <span className="stat-label">Humidity</span>
              <span className="stat-value">{weather.humidity}%</span>
            </div>
            <div className="stat">
              <span className="stat-label">Wind</span>
              <span className="stat-value">{weather.wind} km/h</span>
            </div>
          </div>
          <TempChart points={forecast} />
        </div>
      )}
    </div>
  );
}

