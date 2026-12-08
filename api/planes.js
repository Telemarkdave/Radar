export default async function handler(req, res) {
  const { lat = '55.702', lon = '-4.028', dist = '40' } = req.query;
  const sources = [
    `https://airplanes.live{lat}/${lon}/${dist}`,
    `https://adsb.fi{lat}/lon/${lon}/dist/${dist}`,
    `https://adsb.lol{lat}/lon/${lon}/dist/${dist}`
  ];
  for (const url of sources) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept': 'application/json' }
      });
      if (r.ok) {
        const data = await r.json();
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate');
        return res.status(200).json(data);
      }
    } catch (e) {}
  }
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(502).json({ error: 'Upstream unavailable' });
}
