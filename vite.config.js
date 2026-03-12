import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const NSE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Referer': 'https://www.nseindia.com/',
};

// Vite plugin: fetches a session cookie from NSE homepage, then proxies /api/nse-index
function nsePlugin() {
  let cookieCache = '';
  let cookieExpiry = 0;

  async function refreshCookies() {
    const res = await fetch('https://www.nseindia.com/', { headers: NSE_HEADERS });
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    cookieCache = setCookie.map(c => c.split(';')[0]).join('; ');
    cookieExpiry = Date.now() + 8 * 60 * 1000; // cache 8 min
  }

  return {
    name: 'nse-proxy',
    configureServer(server) {
      server.middlewares.use('/api/dawn-rss', async (_req, res) => {
        try {
          const rssRes = await fetch('https://www.dawn.com/feeds/latest-news', {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/rss+xml, application/xml, text/xml' },
          });
          const xml = await rssRes.text();
          res.setHeader('Content-Type', 'application/xml');
          res.end(xml);
        } catch (e) {
          res.statusCode = 500;
          res.end(`<error>${e.message}</error>`);
        }
      });

      server.middlewares.use('/api/hindu-rss', async (req, res) => {
        // Allow ?feed= param to select section, default to national
        const feedMap = {
          national:      'https://www.thehindu.com/news/national/feeder/default.rss',
          international: 'https://www.thehindu.com/news/international/feeder/default.rss',
          business:      'https://www.thehindu.com/business/feeder/default.rss',
          sport:         'https://www.thehindu.com/sport/feeder/default.rss',
          scitech:       'https://www.thehindu.com/sci-tech/feeder/default.rss',
          editorial:     'https://www.thehindu.com/opinion/editorial/feeder/default.rss',
          opinion:       'https://www.thehindu.com/opinion/feeder/default.rss',
        };
        const section = new URL(req.url, 'http://localhost').searchParams.get('feed') || 'national';
        const feedUrl = feedMap[section] || feedMap.national;
        try {
          const rssRes = await fetch(feedUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/rss+xml, application/xml, text/xml' },
          });
          const xml = await rssRes.text();
          res.setHeader('Content-Type', 'application/xml');
          res.end(xml);
        } catch (e) {
          res.statusCode = 500;
          res.end(`<error>${e.message}</error>`);
        }
      });

      server.middlewares.use('/api/leetcode-potd', async (_req, res) => {
        try {
          const lcRes = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'Mozilla/5.0',
            },
            body: JSON.stringify({
              query: `{ activeDailyCodingChallengeQuestion { date link question { title difficulty topicTags { name } } } }`,
            }),
          });
          const data = await lcRes.json();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        } catch (e) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: e.message }));
        }
      });

      server.middlewares.use('/api/leetcode-weekly', async (req, res) => {
        try {
          const params = new URL(req.url, 'http://localhost').searchParams;
          const year  = parseInt(params.get('year'),  10);
          const month = parseInt(params.get('month'), 10);
          const lcRes = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
            body: JSON.stringify({
              query: `query($year:Int!,$month:Int!){ dailyCodingChallengeV2(year:$year,month:$month){ challenges{ date link question{ title difficulty } } } }`,
              variables: { year, month },
            }),
          });
          const data = await lcRes.json();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        } catch (e) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: e.message }));
        }
      });

      server.middlewares.use('/api/nse-index', async (_req, res) => {
        try {
          if (Date.now() > cookieExpiry) await refreshCookies();
          const nseRes = await fetch('https://www.nseindia.com/api/allIndices', {
            headers: { ...NSE_HEADERS, Cookie: cookieCache },
          });
          if (!nseRes.ok) {
            // Cookie may have expired — force refresh and retry once
            await refreshCookies();
            const retry = await fetch('https://www.nseindia.com/api/allIndices', {
              headers: { ...NSE_HEADERS, Cookie: cookieCache },
            });
            const data = await retry.json();
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
            return;
          }
          const data = await nseRes.json();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        } catch (e) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: e.message }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), nsePlugin()],
})
