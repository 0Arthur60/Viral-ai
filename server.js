const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = process.env.PORT || 3000;
const KEY = process.env.LUMICLIP_API_KEY;
const BASE = "https://api.lumiclip.ai/api/v1";
const PUB = path.join(__dirname, "public");

const send = (res, s, d, t = "application/json; charset=utf-8") => {
  res.writeHead(s, {
    "Content-Type": t,
    "Cache-Control": "no-store"
  });
  res.end(t.startsWith("application/json") ? JSON.stringify(d) : d);
};

const body = req => new Promise((ok, no) => {
  let b = "";
  req.on("data", c => {
    b += c;
    if (b.length > 20000) no(Error("Request too large"));
  });
  req.on("end", () => {
    try {
      ok(JSON.parse(b || "{}"));
    } catch {
      no(Error("Invalid JSON"));
    }
  });
  req.on("error", no);
});

function valid(raw) {
  try {
    let u = new URL(raw);
    let h = u.hostname.replace(/^www\./, "").toLowerCase();
    if (h === "youtu.be")
      return /^[\w-]{11}$/.test(u.pathname.slice(1));
    if (["youtube.com", "m.youtube.com", "music.youtube.com"].includes(h)) {
      if (u.pathname === "/watch")
        return /^[\w-]{11}$/.test(u.searchParams.get("v") || "");
      return /^\/(shorts|live|embed)\/[\w-]{11}$/.test(u.pathname);
    }
    return false;
  } catch {
    return false;
  }
}

async function api(url, opt = {}) {
  let r = await fetch(url, {
    ...opt,
    headers: {
      Authorization: "Bearer " + KEY,
      "Content-Type": "application/json",
      ...(opt.headers || {})
    }
  });
  let raw = await r.text(), d;
  try {
    d = JSON.parse(raw);
  } catch {
    d = { message: raw };
  }
  if (!r.ok)
    throw Object.assign(
      Error(d.message || d.error || "Provider error " + r.status),
      { status: r.status }
    );
  return d;
}

http.createServer(async (req, res) => {
    const password = process.env.SITE_PASSWORD;

  if (!password) {
    res.writeHead(503);
    return res.end("Website security setup pending.");
  }

  const expected = "Basic " + Buffer.from(
    "admin:" + password
  ).toString("base64");

  const crypto = require("node:crypto");
  const a = Buffer.from(req.headers.authorization || "");
  const b = Buffer.from(expected);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.writeHead(401, {
      "WWW-Authenticate": 'Basic realm="ViralCut AI"',
      "Cache-Control": "no-store"
    });
    return res.end("Login required");
  }

  let u = new URL(req.url, "http://localhost");
  try {
    if (req.method === "GET" && u.pathname === "/api/health")
      return send(res, 200, { ok: true, configured: !!KEY });

    if (req.method === "POST" && u.pathname === "/api/generate") {
      if (!KEY)
        return send(res, 503, { error: "Add LUMICLIP_API_KEY to your hosting environment." });

      let b = await body(req);
      if (!valid(b.url || ""))
        return send(res, 400, { error: "Enter a valid public YouTube video URL." });

      let p = { url: b.url.trim() };

      if (Number.isFinite(b.start_time) && b.start_time >= 0)
        p.start_time = b.start_time;

      if (Number.isFinite(b.end_time) && b.end_time > (p.start_time || 0))
        p.end_time = b.end_time;

      return send(res, 202, await api(BASE + "/clips/generate", {
        method: "POST",
        body: JSON.stringify(p)
      }));
    }

    let m = u.pathname.match(/^\/api\/projects\/([\w-]+)$/);

    if (req.method === "GET" && m) {
      if (!KEY)
        return send(res, 503, { error: "Server setup incomplete." });

      return send(res, 200, await api(BASE + "/projects/" + encodeURIComponent(m[1])));
    }

    if (req.method === "GET") {
      let n = u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname.slice(1));
      let f = path.resolve(PUB, n);

      if (!f.startsWith(PUB + path.sep))
        return send(res, 403, "Forbidden", "text/plain");

      if (!fs.existsSync(f) || fs.statSync(f).isDirectory())
        return send(res, 404, "Not found", "text/plain");

      let types = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8"
      };

      return send(res, 200, fs.readFileSync(f), types[path.extname(f)] || "application/octet-stream");
    }

    send(res, 404, { error: "Not found" });
  } catch (e) {
    console.error(e);
    send(res, e.status || 500, { error: e.message || "Unexpected server error." });
  }
}).listen(PORT, () => console.log("ViralCut AI on " + PORT));
