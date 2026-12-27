const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const BASE_PORT = 8080;
const MAX_PORT = 8090;
const SHOULD_OPEN = process.argv.includes('--open');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.zip': 'application/zip'
};

function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    if (/vmware|virtualbox|vethernet|loopback/i.test(name)) continue;
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push({ name, address: iface.address });
      }
    }
  }
  return ips;
}

function getCorsHeaders(contentType) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Private-Network': 'true',
    'Cache-Control': 'no-cache'
  };
  if (contentType) headers['Content-Type'] = contentType;
  return headers;
}

function findInstalledBrowsers() {
  const localApp = process.env.LOCALAPPDATA || '';
  const progFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const progFiles86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  const chromePaths = [
    path.join(progFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(progFiles86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(localApp, 'Google', 'Chrome', 'Application', 'chrome.exe')
  ];
  const coccocPaths = [
    path.join(progFiles, 'CocCoc', 'Browser', 'Application', 'browser.exe'),
    path.join(progFiles86, 'CocCoc', 'Browser', 'Application', 'browser.exe'),
    path.join(localApp, 'CocCoc', 'Browser', 'Application', 'browser.exe')
  ];

  const found = [];
  const chrome = chromePaths.find((p) => fs.existsSync(p));
  if (chrome) found.push({ name: 'Google Chrome', exe: chrome });
  const coccoc = coccocPaths.find((p) => fs.existsSync(p));
  if (coccoc) found.push({ name: 'Cốc Cốc', exe: coccoc });
  return found;
}

function openInBrowsers(url) {
  if (process.platform !== 'win32') return;
  const browsers = findInstalledBrowsers();
  if (browsers.length > 0) {
    browsers.forEach((b) => {
      try {
        const child = spawn(b.exe, [url], { detached: true, stdio: 'ignore' });
        child.unref();
        console.log(`🌐 Đã mở trên ${b.name}: ${url}`);
      } catch (e) {
        // Ignore single browser launch error
      }
    });
  } else {
    const child = spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' });
    child.unref();
  }
}

function createAppServer(getActivePort) {
  return http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, getCorsHeaders());
      res.end();
      return;
    }

    let reqPath = decodeURI(req.url.split('?')[0]);

    if (reqPath === '/api/ip') {
      const ips = getLocalIPs();
      res.writeHead(200, getCorsHeaders('application/json; charset=utf-8'));
      res.end(JSON.stringify({ app: 'ev-maps', port: getActivePort(), ips }));
      return;
    }

    if (reqPath === '/') reqPath = '/index.html';
    const filePath = path.join(__dirname, reqPath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        if (err.code === 'ENOENT') {
          res.writeHead(404, getCorsHeaders('text/plain; charset=utf-8'));
          res.end('404 Không tìm thấy file: ' + reqPath);
        } else {
          res.writeHead(500);
          res.end('Lỗi máy chủ: ' + err.code);
        }
      } else {
        let output = content;
        if (reqPath === '/index.html') {
          const dataJson = JSON.stringify({ app: 'ev-maps', port: getActivePort(), ips: getLocalIPs() });
          output = content.toString('utf8').replace('/*__SERVER_DATA__*/null', dataJson);
        }
        res.writeHead(200, getCorsHeaders(contentType));
        res.end(output);
      }
    });
  });
}

function checkExistingEvMapsServer(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/ip`, { timeout: 1000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve(Boolean(parsed && parsed.ips));
        } catch (e) {
          resolve(false);
        }
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function startOnAvailablePort(port) {
  let activePort = port;
  const server = createAppServer(() => activePort);

  server.on('error', async (err) => {
    if (err.code === 'EADDRINUSE') {
      const isOurs = await checkExistingEvMapsServer(port);
      if (isOurs) {
        const ips = getLocalIPs();
        const primaryIp = ips.length ? ips[0].address : 'localhost';
        console.log('====================================================');
        console.log('ℹ️  MÁY CHỦ WEB ĐÃ CHẠY SẴN!');
        console.log(`💻 Xem trên máy tính:   http://localhost:${port}`);
        console.log(`📱 XEM TRÊN ĐIỆN THOẠI: http://${primaryIp}:${port}`);
        console.log('====================================================');
        if (SHOULD_OPEN) openInBrowsers(`http://localhost:${port}`);
        return;
      }
      if (port < MAX_PORT) {
        startOnAvailablePort(port + 1);
      } else {
        console.error(`❌ Không tìm thấy cổng trống từ ${BASE_PORT} đến ${MAX_PORT}.`);
        process.exit(1);
      }
    } else {
      console.error('❌ Lỗi máy chủ:', err.message);
      process.exit(1);
    }
  });

  server.listen(port, '0.0.0.0', () => {
    activePort = port;
    const ips = getLocalIPs();
    const primaryIp = ips.length ? ips[0].address : 'localhost';
    const localUrl = `http://localhost:${port}`;
    console.log('====================================================');
    console.log('🚀 MÁY CHỦ WEB ĐÃ KHỞI ĐỘNG THÀNH CÔNG!');
    console.log(`💻 Xem trên máy tính:   ${localUrl}`);
    console.log(`📱 XEM TRÊN ĐIỆN THOẠI: http://${primaryIp}:${port}`);
    console.log('====================================================');
    if (SHOULD_OPEN) openInBrowsers(localUrl);
  });
}

startOnAvailablePort(BASE_PORT);
