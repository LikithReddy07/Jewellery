const http = require("http");
const path = require("path");
const express = require("express");
const { base } = require("../configs/site.json");

const HOST = "127.0.0.1";
const DEFAULT_PORT = 3000;
const DIST_DIR = path.join(__dirname, "..", "dist");
// Express mount path for the base path: "/jewellery/" becomes "/jewellery", "/" becomes "".
const MOUNT = base.replace(/\/+$/, "");

function parsePort(value) {
  if (value === undefined || value === "") {
    return DEFAULT_PORT;
  }
  if (!/^[0-9]{1,5}$/.test(value)) {
    return null;
  }
  const port = Number(value);
  return port >= 1 && port <= 65535 ? port : null;
}

function sendStatus(res, status) {
  res.status(status).type("text/plain").send(http.STATUS_CODES[status]);
}

// Resolves the request path against DIST_DIR and rejects it when it is
// malformed or points outside DIST_DIR (raw or percent-encoded "..").
function rejectOutsideDist(req, res, next) {
  let requestPath;
  try {
    requestPath = decodeURIComponent(req.path);
  } catch {
    console.warn(
      `${new Date().toISOString()} rejected malformed path: ${JSON.stringify(req.baseUrl + req.path)}`
    );
    sendStatus(res, 400);
    return;
  }
  const resolved = path.resolve(DIST_DIR, `.${requestPath}`);
  if (resolved !== DIST_DIR && !resolved.startsWith(DIST_DIR + path.sep)) {
    console.warn(
      `${new Date().toISOString()} rejected path outside dist: ${JSON.stringify(req.baseUrl + req.path)}`
    );
    sendStatus(res, 403);
    return;
  }
  next();
}

const PORT = parsePort(process.env.PORT);
if (PORT === null) {
  console.error("Invalid PORT: use an integer from 1 to 65535.");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by");

app.use(`${MOUNT}/ping`, (_req, res) => {
  console.log("health check successful");
  res.status(200).json({ health: "health check successful" });
});

// express.static checks the path again and opens and closes its own file
// streams, on error paths too. Every route has its own index.html in dist.
app.use(MOUNT || "/", rejectOutsideDist, express.static(DIST_DIR));

// Unknown paths under the base get dist/404.html with status 404, as GitHub
// Pages does, so local checks see the same status codes as the live site.
app.get(`${MOUNT}/*`, (_req, res, next) => {
  console.log("unknown path, serving 404.html");
  res.status(404).sendFile("404.html", { root: DIST_DIR }, (err) => {
    if (err) {
      next(err);
    }
  });
});

app.use((_req, res) => {
  sendStatus(res, 404);
});

// Generic error responses: no stack traces or file paths reach the client.
app.use((err, _req, res, next) => {
  console.error("request failed:", err.message);
  if (res.headersSent) {
    next(err);
    return;
  }
  sendStatus(res, err.status >= 400 && err.status < 500 ? err.status : 500);
});

app.listen(PORT, HOST, () => {
  console.log(`server running at http://${HOST}:${PORT}${base}`);
});
