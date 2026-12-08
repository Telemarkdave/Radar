module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const lat = parseFloat((req.query && req.query.lat) || '55.702');
  const lon = parseFloat((req.query && req.query.lon) || '-4.028');
  const dist = parseFloat((req.query && req.query.dist) || '40');

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json'
  };

  const sources = [
    ['https://opendata', 'adsb', 'fi'].join('.') + '/api/v2/lat/' + lat + '/lon/' + lon + '/dist/' + dist,
    ['https://api', 'airplanes', 'live'].join('.') + '/v2/point/' + lat + '/' + lon + '/' + dist,
    ['https://api', 'adsb', 'lol'].join('.') + '/v2/lat/' + lat + '/lon/' + lon + '/dist/' + dist
  ];

  const errors = [];

  for (let i = 0; i < sources.length; i++) {
    try {
      const r = await fetch(sources[i], { headers: headers });
      if (r.ok) {
        const data = await r.json();
        if (data && Array.isArray(data.ac)) {
          res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate');
          return res.status(200).json(data);
        }
      }
      errors.push(r.status);
    } catch (e) {
      errors.push(e.message || 'err');
    }
  }

  res.status(502).json({ error: errors.join(' | ') });
};
