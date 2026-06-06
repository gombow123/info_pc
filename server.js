const http = require('http');
const fs = require('fs');
const path = require('path');
const { getAsync } = require('./db');

const publicDir = __dirname;

const contentType = (ext) => {
  switch (ext) {
    case '.html': return 'text/html';
    case '.css': return 'text/css';
    case '.js': return 'application/javascript';
    case '.json': return 'application/json';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    default: return 'application/octet-stream';
  }
};

const serveFile = (res, filePath) => {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Archivo no encontrado');
    }
    res.writeHead(200, { 'Content-Type': contentType(path.extname(filePath)) });
    res.end(data);
  });
};

const server = http.createServer((req, res) => {
  // CORS (para permitir fetch desde tu HTML)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET') {
    if (pathname === '/' || pathname === '/login.html') {
      return serveFile(res, path.join(publicDir, 'login.html'));
    }

    const requestedFile = path.join(publicDir, pathname);
    if (requestedFile.startsWith(publicDir)) {
      return serveFile(res, requestedFile);
    }
  }

  if (req.method === 'POST' && pathname === '/login') {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const row = await getAsync(
          `SELECT * FROM usuarios WHERE usuario = ? AND password = ?`,
          [data.usuario, data.password]
        );

        if (row) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, usuario: row.usuario }));
        } else {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false }));
        }
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });

    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Ruta no encontrada');
});

server.listen(3000, () => {
  console.log('Servidor en http://localhost:3000');
});
