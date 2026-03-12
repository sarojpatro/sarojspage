import { useState, useEffect } from "react";

const RSS_URL = "/api/dawn-rss";
const INDIA_RE = /\bindia\b/i;

function mentionsIndia(a) {
  return INDIA_RE.test(a.title) || INDIA_RE.test(a.category) || INDIA_RE.test(a.desc);
}

function parseRSS(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");
  // Fetch more items so we have plenty to sort
  const items = Array.from(doc.querySelectorAll("item")).slice(0, 30);
  const parsed = items.map((item) => {
    const get = (tag) => item.querySelector(tag)?.textContent?.trim() ?? "";
    const rawDesc = get("description");
    const tmp = document.createElement("div");
    tmp.innerHTML = rawDesc;
    const desc = tmp.textContent.replace(/\s+/g, " ").trim();
    return {
      title:    get("title"),
      link:     get("link"),
      category: get("category"),
      pubDate:  get("pubDate"),
      desc,
    };
  });
  // India-related articles float to the top, order preserved within each group
  return [
    ...parsed.filter(mentionsIndia),
    ...parsed.filter((a) => !mentionsIndia(a)),
  ].slice(0, 15);
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DawnNews() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchNews = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(RSS_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const parsed = parseRSS(xml);
      if (!parsed.length) throw new Error("No articles found.");
      setArticles(parsed);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message || "Failed to load news.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
    const timer = setInterval(fetchNews, 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card news-card">
      <div className="card-header">
        <img
          src="https://www.dawn.com/favicon.ico"
          alt="Dawn"
          className="news-favicon"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
        />
        <h2>Dawn News</h2>
        <button className="refresh-btn" onClick={fetchNews} title="Refresh" disabled={loading}>
          {loading ? "…" : "⟳"}
        </button>
      </div>

      {error && <div className="error-msg">⚠️ {error}</div>}
      {loading && !articles.length && <div className="loader">Loading headlines…</div>}

      <ul className="news-list">
        {articles.map((a, i) => (
          <li key={i} className="news-item">
            <div className="news-meta">
              {a.category && <span className="news-cat">{a.category}</span>}
              {mentionsIndia(a) && <span className="news-india-tag">🇮🇳 India</span>}
              <span className="news-time">{timeAgo(a.pubDate)}</span>
            </div>
            <a className="news-title" href={a.link} target="_blank" rel="noreferrer">
              {a.title}
            </a>
            {a.desc && <p className="news-desc">{a.desc.slice(0, 160)}{a.desc.length > 160 ? "…" : ""}</p>}
          </li>
        ))}
      </ul>

      {lastUpdated && (
        <p className="update-time">
          Via Dawn RSS · {lastUpdated.toLocaleTimeString("en-PK")}
        </p>
      )}
    </div>
  );
}
