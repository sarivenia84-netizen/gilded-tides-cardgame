// Static server serving game/ at http://localhost:8080
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';

const here = fileURLToPath(new URL('.', import.meta.url));

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost:8080');
  const pathname = url.pathname;

  if (pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>GILDED TIDES Game Server</body></html>');
    return;
  }

  // Serve files from game/ directory
  let filePath = join(here, 'game', pathname === '/game' ? 'index.html' : pathname.trimStart('/'));
  
  // Add .html extension if no extension and it's a directory request
  if (!existsSync(filePath) && !pathname.includes('.')) {
    filePath = join(here, 'game', pathname, 'index.html');
  }

  if (existsSync(filePath)) {
    const ext = pathname.slice(pathname.lastIndexOf('.')).toLowerCase();
    let contentType = 'text/plain';
    switch (ext) {
      case '.html': contentType = 'text/html'; break;
      case '.js': contentType = 'text/javascript'; break;
      case '.css': contentType = 'text/css'; break;
      case '.png': contentType = 'image/png'; break;
      case '.jpg': case '.jpeg': contentType = 'image/jpeg'; break;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(require('fs').readFileSync(filePath));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(8080, () => {
  console.log('Server running at http://localhost:8080');
  console.log('Serving game/ at http://localhost:8080/game');
});