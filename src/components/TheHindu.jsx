import { useState, useEffect } from "react";

const SECTIONS = [
  { key: "national",      label: "National" },
  { key: "international", label: "World" },
  { key: "business",      label: "Business" },
  { key: "sport",         label: "Sport" },
  { key: "scitech",       label: "Sci-Tech" },
  { key: "editorial",    label: "Editorial" },
  { key: "opinion",      label: "Opinion" },
];

function parseRSS(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");
  const items = Array.from(doc.querySelectorAll("item")).slice(0, 15);
  return items.map((item) => {
    const get = (tag) => item.querySelector(tag)?.textContent?.trim() ?? "";
    const thumb = item.querySelector("content")?.getAttribute("url") ?? null;
    const link = get("link");
    const isPremium = /\/premium\/|\/subscription\/|subscription-only/i.test(link);
    return {
      title:   get("title"),
      link,
      category: get("category"),
      pubDate:  get("pubDate"),
      desc:    get("description").replace(/\s+/g, " ").trim(),
      thumb,
      isPremium,
    };
  });
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function TheHindu() {
  const [section, setSection]   = useState("national");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchNews = async (sec = section) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/hindu-rss?feed=${sec}`);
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
    fetchNews(section);
    const timer = setInterval(() => fetchNews(section), 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, [section]);

  return (
    <div className="card news-card">
      <div className="card-header">
        <img
          src="https://www.thehindu.com/favicon.ico"
          alt="The Hindu"
          className="news-favicon"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
        />
        <h2>The Hindu</h2>
        <button className="refresh-btn" onClick={() => fetchNews(section)} title="Refresh" disabled={loading}>
          {loading ? "…" : "⟳"}
        </button>
      </div>

      {/* Section tabs */}
      <div className="hindu-tabs">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            className={`hindu-tab ${section === s.key ? "active" : ""}`}
            onClick={() => setSection(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && <div className="error-msg">⚠️ {error}</div>}
      {loading && !articles.length && <div className="loader">Loading headlines…</div>}

      <ul className="news-list">
        {articles.map((a, i) => (
          <li key={i} className="news-item">
            <div className="news-item-inner">
              {a.thumb && (
                <img
                  src={a.thumb}
                  alt=""
                  className="news-thumb"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              )}
              <div className="news-body">
                <div className="news-meta">
                  {a.category && <span className="news-cat hindu-cat">{a.category}</span>}
                  {a.isPremium && <span className="news-premium-badge">★ Premium</span>}
                  <span className="news-time">{timeAgo(a.pubDate)}</span>
                </div>
                <a className="news-title" href={a.link} target="_blank" rel="noreferrer">
                  {a.title}
                </a>
                {a.desc && (
                  <p className="news-desc">{a.desc.slice(0, 140)}{a.desc.length > 140 ? "…" : ""}</p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {lastUpdated && (
        <p className="update-time">
          Via The Hindu RSS · {lastUpdated.toLocaleTimeString("en-IN")}
        </p>
      )}
    </div>
  );
}
