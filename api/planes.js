module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const lat = parseFloat(req.query.lat || '55.702');
  const lon = parseFloat(req.query.lon || '-4.028');
  const dist = parseFloat(req.query.dist || '40');

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json'
  };

  const sources = [
    `https://adsb.fi{lat}/lon/${lon}/dist/${dist}`,
    `https://airplanes.live{lat}/${lon}/${dist}`,
    `https://adsb.lol{lat}/lon/${lon}/dist/${dist}`
  ];

  const errors = [];

  for (const url of sources) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(4000) });
      if (r.ok) {
        const data = await r.json();
        if (data && Array.isArray(data.ac)) {
          res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate');
          return res.status(200).json(data);
        }
      }
      errors.push(r.status);
    } catch (e) {
      errors.push('timeout');
    }
  }

  // Backup 4: OpenSky Network (university servers, works cleanly from AWS)
  try {
    const degLat = (dist + 5) / 60;
    const degLon = (dist + 5) / (60 * Math.cos(lat * Math.PI / 180));
    const osUrl = `https://opensky-network.org{(lat - degLat).toFixed(4)}&lomin=${(lon - degLon).toFixed(4)}&lamax=${(lat + degLat).toFixed(4)}&lomax=${(lon + degLon).toFixed(4)}`;
    const osRes = await fetch(osUrl, { headers, signal: AbortSignal.timeout(6000) });
    if (osRes.ok) {
      const raw = await osRes.json();
      const ac = (raw.states || [])
        .filter(s => s[5] !== null && s[6] !== null && !s[8])
        .map(s => ({
          hex: (s[0] || '').trim(),
          flight: (s[1] || '').trim(),
          lon: s[5],
          lat: s[6],
          alt_baro: s[7] ? Math.round(s[7] * 3.28084) : null,
          gs: s[9] ? Math.round(s[9] * 1.94384) : undefined,
          track: s[10] !== null ? s[10] : undefined
        }));
      res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate');
      return res.status(200).json({ ac });
    }
    errors.push(`OS:${osRes.status}`);
  } catch (e) {
    errors.push('OS:err');
  }

  res.status(502).json({ error: errors.join(',') });
}
