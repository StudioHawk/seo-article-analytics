const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const CONFIG_FILE = path.join(__dirname, 'config.json');
const PORT = 9876;

let config = {};
if (fs.existsSync(CONFIG_FILE)) {
  try { config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch (e) { config = {}; }
}

function saveConfig() {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function readBody(req) {
  return new Promise(resolve => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => resolve(body));
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const respond = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(data));
  };

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (parsed.pathname === '/' || parsed.pathname === '/wizard.html') {
      const html = fs.readFileSync(path.join(__dirname, 'wizard.html'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(html);
    }

    if (parsed.pathname === '/api/status') {
      return respond(200, {
        site_url: config.site_url || null,
        competitors: config.competitors || [],
        auto_discover: config.auto_discover || false,
        setup_complete: config.setup_complete || false
      });
    }

    if (parsed.pathname === '/api/save-config' && req.method === 'POST') {
      const data = JSON.parse(await readBody(req));
      if (data.site_url) config.site_url = data.site_url.trim().replace(/\/+$/, '');
      if (data.competitors !== undefined) config.competitors = data.competitors;
      if (data.auto_discover !== undefined) config.auto_discover = data.auto_discover;
      config.setup_complete = true;
      config.setup_completed_at = new Date().toISOString();
      saveConfig();
      return respond(200, { ok: true });
    }

    if (parsed.pathname === '/api/shutdown') {
      respond(200, { ok: true });
      setTimeout(() => process.exit(0), 500);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    console.error('Server error:', err);
    respond(500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`\n  SEO Analytics Setup Wizard`);
  console.log(`  Open in your browser: http://localhost:${PORT}\n`);
});
