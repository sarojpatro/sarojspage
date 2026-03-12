import { useState, useEffect } from "react";

const DIFF = {
  Easy:   { bg: "rgba(0,184,163,0.12)", color: "#00b8a3", border: "rgba(0,184,163,0.35)" },
  Medium: { bg: "rgba(255,177,0,0.12)",  color: "#ffb700", border: "rgba(255,177,0,0.35)"  },
  Hard:   { bg: "rgba(255,55,95,0.12)",  color: "#ff375f", border: "rgba(255,55,95,0.35)"  },
};

function DiffBadge({ d }) {
  const s = DIFF[d] || DIFF.Medium;
  return (
    <span className="lc-difficulty" style={{ background: s.bg, color: s.color, borderColor: s.border }}>
      {d}
    </span>
  );
}

// "2026-03-05" → "Mar 5"
function shortDate(iso) {
  const [, m, d] = iso.split("-");
  const month = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][parseInt(m, 10) - 1];
  return `${month} ${parseInt(d, 10)}`;
}

// Returns an array of YYYY-MM-DD strings for the last `n` days including today
function lastNDates(n) {
  const dates = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates; // [today, yesterday, ...]
}

async function fetchMonthChallenges(year, month) {
  const res  = await fetch(`/api/leetcode-weekly?year=${year}&month=${month}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error);
  return json?.data?.dailyCodingChallengeV2?.challenges || [];
}

export default function LeetCodePOTD() {
  const [today,   setToday]   = useState(null);
  const [history, setHistory] = useState([]); // last 6 days
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch today via activeDailyCodingChallengeQuestion (includes tags)
      const potdRes  = await fetch("/api/leetcode-potd");
      const potdJson = await potdRes.json();
      if (potdJson.error) throw new Error(potdJson.error);
      const q = potdJson?.data?.activeDailyCodingChallengeQuestion;
      if (!q) throw new Error("No data returned");

      const todayEntry = {
        date:  q.date,
        link:  `https://leetcode.com${q.link}`,
        title: q.question.title,
        difficulty: q.question.difficulty,
        tags:  q.question.topicTags.map((t) => t.name),
      };
      setToday(todayEntry);

      // Fetch monthly challenges for last 7 days (may span two months)
      const dates   = lastNDates(8); // [today … 7 days ago]
      const months  = [...new Set(dates.map((d) => d.slice(0, 7)))]; // "YYYY-MM" unique months

      const allChallenges = (
        await Promise.all(
          months.map((ym) => {
            const [y, m] = ym.split("-").map(Number);
            return fetchMonthChallenges(y, m);
          })
        )
      ).flat();

      const dateSet = new Set(dates.slice(1)); // exclude today (already shown)
      const past = allChallenges
        .filter((c) => dateSet.has(c.date))
        .sort((a, b) => b.date.localeCompare(a.date)) // newest first
        .map((c) => ({
          date:       c.date,
          link:       `https://leetcode.com${c.link}`,
          title:      c.question.title,
          difficulty: c.question.difficulty,
        }));

      setHistory(past);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card lc-card">
      <div className="card-header">
        <span className="card-icon">
          <img src="https://leetcode.com/favicon.ico" alt="" className="lc-favicon" />
        </span>
        <h2>LeetCode — Daily Question</h2>
      </div>

      {loading && <div className="loader">Loading…</div>}
      {error   && <div className="error-msg">⚠️ {error}</div>}

      {today && !loading && (
        <div className="lc-body">
          {/* ── Today ── */}
          <div className="lc-today">
            <p className="lc-date">Today · {today.date}</p>
            <a href={today.link} target="_blank" rel="noreferrer" className="lc-title">
              {today.title}
            </a>
            <div className="lc-meta">
              <DiffBadge d={today.difficulty} />
              <div className="lc-tags">
                {today.tags.map((tag) => (
                  <span key={tag} className="lc-tag">{tag}</span>
                ))}
              </div>
            </div>
            <a href={today.link} target="_blank" rel="noreferrer" className="lc-solve-btn">
              Solve on LeetCode →
            </a>
          </div>

          {/* ── Last 6 days ── */}
          {history.length > 0 && (
            <div className="lc-history">
              <p className="lc-history-label">Last 7 days</p>
              <ul className="lc-history-list">
                {history.map((p) => (
                  <li key={p.date} className="lc-history-item">
                    <span className="lc-history-date">{shortDate(p.date)}</span>
                    <a href={p.link} target="_blank" rel="noreferrer" className="lc-history-title">
                      {p.title}
                    </a>
                    <DiffBadge d={p.difficulty} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
