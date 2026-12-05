// Servidor local Node.js (zero dependências externas) para executar o site + API Broski localmente.
// Uso: node server.js  ->  http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");
const { createOrder, getOrder, recordWebhookEvent, verifyWebhookSignature, getEnv } = require("./api/_broski");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const processedWebhookEvents = new Set();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp"
};

function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error("body_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res, status, data, extraHeaders) {
  const headers = Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  }, extraHeaders || {});
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, "http://localhost:" + PORT);
  const pathname = urlObj.pathname;

  // Bloquear acesso a ficheiros privados
  if (/^\/(server\/|api\/_broski\.js|api\/broski\.php|server\.js|\.env|\.htaccess|\.gitignore)/i.test(pathname)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  // POST /api/checkout (ou /api/checkout.php)
  if ((pathname === "/api/checkout" || pathname === "/api/checkout.php") && req.method === "POST") {
    let body;
    try {
      const raw = await readBody(req, 64 * 1024);
      body = JSON.parse(raw);
    } catch (err) {
      if (err && err.message === "body_too_large") {
        sendJson(res, 413, { error: { type: "invalid_request", code: "body_too_large", message: "Pedido demasiado grande." } });
      } else {
        sendJson(res, 400, { error: { type: "invalid_request", code: "invalid_json", message: "Corpo JSON inválido." } });
      }
      return;
    }

    try {
      const result = await createOrder(body);
      const headers = result.retryAfter ? { "Retry-After": result.retryAfter } : {};
      sendJson(res, result.status, result.body, headers);
    } catch (err) {
      console.error("[server/checkout]", err);
      sendJson(res, 502, { error: { type: "internal_error", code: "gateway_unreachable", message: "Não foi possível contactar o serviço de pagamentos. Tente novamente." } });
    }
    return;
  }

  // GET /api/order-status (ou /api/order-status.php)
  if ((pathname === "/api/order-status" || pathname === "/api/order-status.php") && req.method === "GET") {
    try {
      const id = urlObj.searchParams.get("id") || "";
      const result = await getOrder(id);
      sendJson(res, result.status, result.body);
    } catch (err) {
      console.error("[server/order-status]", err);
      sendJson(res, 502, { error: { type: "internal_error", code: "gateway_unreachable", message: "Não foi possível consultar o estado do pagamento." } });
    }
    return;
  }

  // POST /api/webhook (ou /api/webhook.php)
  if ((pathname === "/api/webhook" || pathname === "/api/webhook.php") && req.method === "POST") {
    try {
      const raw = await readBody(req, 256 * 1024);
      const check = verifyWebhookSignature(raw, req.headers["broski-signature"] || "", getEnv("BROSKI_WEBHOOK_SECRET", ""));
      if (!check.ok) {
        sendJson(res, 400, { error: "invalid_signature", reason: check.reason });
        return;
      }
      const evt = JSON.parse(raw);
      if (evt && evt.id && processedWebhookEvents.has(evt.id)) {
        sendJson(res, 200, { received: true, duplicate: true });
        return;
      }
      if (evt && evt.id) processedWebhookEvents.add(evt.id);
      recordWebhookEvent(evt);
      console.log("[broski/webhook]", evt && evt.type, evt && evt.id);
      sendJson(res, 200, { received: true });
    } catch (err) {
      console.error("[server/webhook]", err);
      sendJson(res, 400, { error: "invalid_json" });
    }
    return;
  }

  // Ficheiros estáticos
  let relPath = decodeURIComponent(pathname);
  if (relPath === "/") relPath = "/index.html";
  let filePath = path.join(ROOT, relPath);

  // URLs limpas (/about -> /about.html)
  if (!fs.existsSync(filePath) && fs.existsSync(filePath + ".html")) {
    filePath = filePath + ".html";
  }

  // Prevenir directory traversal
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(ROOT))) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log("Clube Laços Solidários — servidor ativo em http://localhost:" + PORT);
});
