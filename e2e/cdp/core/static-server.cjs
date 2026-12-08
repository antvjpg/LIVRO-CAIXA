'use strict';

/* C.O.D.E. CDP — servidor HTTP estático somente leitura.
 *
 * Porta efêmera (listen(0)) em loopback, raiz explícita (rootDir) e bloqueio
 * de path traversal por comparação de caminho relativo (../, absoluto ou
 * irmão com o mesmo prefixo de string). URI malformada responde 400.
 */

const fs = require('fs');
const http = require('http');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function startStaticServer({ rootDir }) {
  if (typeof rootDir !== 'string' || !rootDir) {
    throw new TypeError('startStaticServer: rootDir é obrigatório');
  }
  const raiz = path.resolve(rootDir);
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let rel;
      try {
        rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      } catch {
        res.writeHead(400, { 'content-type': 'text/plain' }).end('bad request');
        return;
      }
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.resolve(raiz, '.' + rel);
      const caminhoRelativo = path.relative(raiz, file);
      if (caminhoRelativo.startsWith('..') || path.isAbsolute(caminhoRelativo)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
          return;
        }
        res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({
        server,
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

module.exports = { startStaticServer, MIME };
