const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 3000);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/slides') {
      const names = (await fs.readdir(path.join(root, 'sides'))).filter(name => /^\d+-.*\.md$/i.test(name)).sort((a, b) => Number(a.split('-')[0]) - Number(b.split('-')[0]) || a.localeCompare(b));
      const slides = await Promise.all(names.map(async name => ({ name, markdown: await fs.readFile(path.join(root, 'sides', name), 'utf8') })));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify(slides));
    }
    const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    const content = await fs.readFile(filename);
    res.writeHead(200, { 'Content-Type': (types[path.extname(filename)] || 'application/octet-stream') + (['.html', '.js', '.css', '.md'].includes(path.extname(filename)) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-cache' });
    res.end(content);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(error.code === 'ENOENT' ? 'Not found' : 'Unable to load this resource');
  }
}).listen(port, '0.0.0.0', () => console.log(`Spectacle is ready at http://localhost:${port} — add numbered .md files to /sides`));
