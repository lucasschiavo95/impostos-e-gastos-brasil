// Serve a pasta site/ numa porta livre, para os testes de navegador.
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', 'site');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

module.exports = async () => {
  const servidor = http.createServer((q, r) => {
    const arq = path.join(RAIZ, q.url.split('?')[0].replace(/\/$/, '/index.html'));
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(arq)] || 'application/octet-stream' }); fs.createReadStream(arq).pipe(r);
  });
  await new Promise((ok) => servidor.listen(0, ok));
  return { url: `http://localhost:${servidor.address().port}/`, fechar: () => servidor.close() };
};
