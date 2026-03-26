const BACKEND = process.env.RAILWAY_URL;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'POST') {
    let body = '';
    await new Promise(resolve => {
      req.on('data', chunk => body += chunk);
      req.on('end', resolve);
    });
    const { url } = JSON.parse(body);
    const upstream = await fetch(`${BACKEND}/info?url=${encodeURIComponent(url)}`);
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  }

  if (req.method === 'GET') {
    const { url, quality, type } = req.query;
    const upstream = await fetch(
      `${BACKEND}/download?url=${encodeURIComponent(url)}&quality=${quality}&type=${type}`
    );
    res.setHeader('Content-Type', upstream.headers.get('content-type'));
    res.setHeader('Content-Disposition', upstream.headers.get('content-disposition'));
    upstream.body.pipeTo(new WritableStream({
      write(chunk) { res.write(chunk); },
      close() { res.end(); }
    }));
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}