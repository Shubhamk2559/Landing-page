// Instatime landing + admin panel (no dependencies, Node 18+)
// Env: ADMIN_PASSWORD (required), SESSION_SECRET (optional), PORT (default 3000), DATA_DIR (default /data)
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || "/data";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SECRET = process.env.SESSION_SECRET || ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) { console.error("ADMIN_PASSWORD env required"); process.exit(1); }
fs.mkdirSync(DATA_DIR, { recursive: true });

const CFG_FILE = path.join(DATA_DIR, "config.json");
const IMG_FILE = path.join(DATA_DIR, "image.bin");
const IMG_META = path.join(DATA_DIR, "image.type");
const DEFAULT_IMG = path.join(__dirname, "home.jpg");
const CSS = fs.readFileSync(path.join(__dirname, "page.css"), "utf8");

const DEFAULTS = {
  title: "Desi Baddie",
  text: "Your private collection is just one tap away.",
  button: "Join Our Channel",
  channelLink: "https://t.me/YOUR_CHANNEL",
  fine: "18+ only. By continuing you confirm you are an adult.",
  imgv: 1,
};
const FIELDS = [
  ["title", "Title", 60],
  ["text", "Text", 200],
  ["button", "Button text", 40],
  ["channelLink", "Channel link (https://t.me/...)", 300],
  ["fine", "Footer text", 200],
];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => { u = String(u || "").trim(); return /^(https?:\/\/|tg:\/\/)[^\s<>"']+$/i.test(u) ? u : ""; };
const hmac = (data) => crypto.createHmac("sha256", SECRET).update(data).digest("hex");
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

function getCfg() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(CFG_FILE, "utf8")); } catch {}
  return { ...DEFAULTS, ...saved };
}
function saveCfg(c) {
  const tmp = CFG_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(c));
  fs.renameSync(tmp, CFG_FILE);
}

const PLANE = (s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path fill="#fff" d="M21.9 3.6 2.8 10.9c-1.3.5-1.3 1.3-.2 1.6l4.9 1.5 1.9 5.8c.2.6.1.8.7.8.4 0 .6-.2.9-.5l2.3-2.3 4.8 3.5c.9.5 1.5.2 1.7-.8l3.2-15.1c.3-1.2-.5-1.8-1.4-1.4ZM8.5 13.6l9.9-6.2c.5-.3.9-.1.5.2l-8.1 7.3-.3 3.3-2-4.6Z"/></svg>`;
const FONT = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+Bhai+2:wght@400;500;600;700;800&display=swap" rel="stylesheet">`;

function landing(c) {
  const [first = "", ...rest] = String(c.title || "").trim().split(/\s+/);
  const t1 = esc(first), t2 = esc(rest.join(" "));
  const titleHtml = t2 ? `${t1} <span>${t2}</span>` : `<span>${t1}</span>`;
  const link = safeUrl(c.channelLink) || "#";
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fbc3d9">
<title>${t1} ${t2} - Telegram Channel</title>
<meta name="description" content="${esc(c.text)}">
${FONT}
<style>${CSS}</style></head>
<body><div class="sky"><i></i><i></i><i></i></div>
<main>
<div class="ringwrap"><div class="ring"><img src="/img?v=${esc(c.imgv)}" alt="" width="170" height="170"></div></div>
<section class="card">
<h1>${titleHtml}</h1>
<p class="sub">${esc(c.text)}</p>
<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${PLANE(21)}<span>${esc(c.button)}</span></a>
</section>
<div class="on"><b></b>Always Online</div>
<div class="fine">${esc(c.fine)}</div>
</main></body></html>`;
}

const ADMIN_CSS = `
.card{text-align:left;margin-top:0}
h1{font-size:1.9rem;text-align:center}
label{display:block;margin:14px 0 4px;font-weight:700;font-size:.95rem;color:var(--muted)}
input[type=text],input[type=password]{width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:#fff0f6;font-family:inherit;font-size:1.05rem;color:var(--ink);outline:none}
input:focus{border-color:var(--sky-d)}
.btn{margin-top:18px}
.ghost{background:#fff;color:var(--sky-d);border:1px solid var(--line);box-shadow:none;font-size:1.05rem}
.msg{padding:10px 12px;border-radius:12px;margin:12px 0 0;font-weight:600;font-size:.98rem}
.ok{background:#e4f7ea;color:#1c6b3a}.err{background:#fdeaea;color:#a32d2d}
hr{border:0;border-top:1px solid var(--line);margin:22px 0 6px}
.pre{width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid var(--sky2);display:block;margin:10px 0}
.row{display:flex;gap:10px}.row form{flex:1}
`;
const shell = (inner) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><title>Admin</title>${FONT}
<style>${CSS}${ADMIN_CSS}</style></head>
<body><div class="sky"><i></i><i></i><i></i></div><main>${inner}</main></body></html>`;

const loginPage = (msg = "") => shell(`<section class="card"><h1>Admin <span>Login</span></h1>
${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}
<form method="post" action="/admin/login">
<label>Password</label><input type="password" name="password" autocomplete="current-password" required autofocus>
<button class="btn" type="submit">Login</button></form></section>`);

function panelPage(c, note = "", isErr = false) {
  const fields = FIELDS.map(([k, label, max]) =>
    `<label>${esc(label)}</label><input type="text" name="${k}" maxlength="${max}" value="${esc(c[k])}">`).join("");
  return shell(`<section class="card"><h1>Admin <span>Panel</span></h1>
${note ? `<div class="msg ${isErr ? "err" : "ok"}">${esc(note)}</div>` : ""}
<form method="post" action="/admin/save">${fields}
<button class="btn" type="submit">Save</button></form>
<hr>
<label>Profile image (shown in a circle)</label>
<img class="pre" src="/img?v=${esc(c.imgv)}" alt="">
<input type="file" id="file" accept="image/*" style="margin-top:8px;font-family:inherit">
<form method="post" action="/admin/image-reset"><button class="btn ghost" type="submit">Reset to default image</button></form>
<hr>
<div class="row"><form method="get" action="/"><button class="btn ghost" type="submit">View page</button></form>
<form method="post" action="/admin/logout"><button class="btn ghost" type="submit">Logout</button></form></div>
</section>
<script>
document.getElementById('file').addEventListener('change',function(e){
  var f=e.target.files[0]; if(!f) return;
  var img=new Image();
  img.onload=function(){
    var s=Math.min(img.width,img.height),sx=(img.width-s)/2,sy=(img.height-s)/2;
    var cv=document.createElement('canvas'); cv.width=cv.height=400;
    cv.getContext('2d').drawImage(img,sx,sy,s,s,0,0,400,400);
    cv.toBlob(function(b){
      fetch('/admin/image',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:b})
        .then(function(r){ if(r.ok) location.href='/admin?saved=1'; else alert('Image upload failed. Please try again.'); });
    },'image/jpeg',0.85);
  };
  img.src=URL.createObjectURL(f);
});
</script>`);
}

// ---- helpers ----
const fails = new Map(); // ip -> {n, until}
const clientIp = (req) => {
  const x = String(req.headers["x-forwarded-for"] || "").split(",").map((s) => s.trim()).filter(Boolean);
  return x.length ? x[x.length - 1] : req.socket.remoteAddress || "x";
};
const isHttps = (req) => String(req.headers["x-forwarded-proto"] || "").includes("https");
function readBody(req, max) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on("data", (d) => { n += d.length; if (n > max) { reject(Object.assign(new Error("too big"), { code: 413 })); req.destroy(); } else chunks.push(d); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
const send = (res, status, body, headers = {}) => { res.writeHead(status, { "Content-Type": "text/html; charset=utf-8", ...headers }); res.end(body); };
const redirect = (res, to, headers = {}) => { res.writeHead(303, { Location: to, ...headers }); res.end(); };
const adminHeaders = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY" };
const cookie = (req, val, age) => `sess=${val}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${isHttps(req) ? "; Secure" : ""}`;

function makeSession() { const exp = Date.now() + 7 * 24 * 3600 * 1000; return `${exp}.${hmac("sess" + exp)}`; }
function isAdmin(req) {
  const m = (req.headers.cookie || "").match(/(?:^|;\s*)sess=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEq(sig, hmac("sess" + exp));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname.replace(/\/+$/, "") || "/";

    if (p === "/favicon.ico") { res.writeHead(204); return res.end(); }
    if (p === "/healthz") { res.writeHead(200); return res.end("ok"); }

    if (p === "/" && req.method === "GET")
      return send(res, 200, landing(getCfg()), { "Cache-Control": "public, max-age=30" });

    if (p === "/img" && req.method === "GET") {
      let file = DEFAULT_IMG, type = "image/jpeg";
      if (fs.existsSync(IMG_FILE)) { file = IMG_FILE; try { type = fs.readFileSync(IMG_META, "utf8").trim() || type; } catch {} }
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end("no image"); }
      res.writeHead(200, { "Content-Type": type, "Cache-Control": "public, max-age=86400" });
      return fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
    }

    if (p === "/admin" || p.startsWith("/admin/")) {
      if (p === "/admin/login" && req.method === "POST") {
        const ip = clientIp(req), f = fails.get(ip) || { n: 0, until: 0 };
        if (f.n >= 5 && Date.now() < f.until) return send(res, 429, loginPage("Too many failed attempts. Please try again in 15 minutes."), adminHeaders);
        if (f.n >= 5) f.n = 0;
        const pw = new URLSearchParams((await readBody(req, 4096)).toString()).get("password") || "";
        const ok = safeEq(crypto.createHash("sha256").update(pw).digest("hex"), crypto.createHash("sha256").update(ADMIN_PASSWORD).digest("hex"));
        if (!ok) { f.n++; f.until = Date.now() + 15 * 60 * 1000; fails.set(ip, f); return send(res, 401, loginPage("Incorrect password"), adminHeaders); }
        fails.delete(ip);
        return redirect(res, "/admin", { "Set-Cookie": cookie(req, makeSession(), 604800) });
      }

      if (!isAdmin(req)) {
        if (req.method !== "GET") { res.writeHead(401); return res.end("login required"); }
        return send(res, 200, loginPage(), adminHeaders);
      }

      if (p === "/admin" && req.method === "GET")
        return send(res, 200, panelPage(getCfg(), url.searchParams.get("saved") ? "Changes saved ✔" : ""), adminHeaders);

      if (p === "/admin/save" && req.method === "POST") {
        const form = new URLSearchParams((await readBody(req, 20000)).toString());
        const cur = getCfg(), next = { ...cur };
        for (const [k, , max] of FIELDS) {
          const v = String(form.get(k) ?? "").trim().slice(0, max);
          if (k === "channelLink" && !safeUrl(v))
            return send(res, 400, panelPage({ ...cur, ...Object.fromEntries(form) }, "Channel link must start with https:// or tg://", true), adminHeaders);
          next[k] = v;
        }
        saveCfg(next);
        return redirect(res, "/admin?saved=1");
      }

      if (p === "/admin/image" && req.method === "POST") {
        const type = String(req.headers["content-type"] || "").split(";")[0];
        if (!["image/jpeg", "image/png", "image/webp"].includes(type)) { res.writeHead(400); return res.end("bad type"); }
        const buf = await readBody(req, 2 * 1024 * 1024);
        fs.writeFileSync(IMG_FILE, buf); fs.writeFileSync(IMG_META, type);
        saveCfg({ ...getCfg(), imgv: Date.now() });
        res.writeHead(200); return res.end("ok");
      }

      if (p === "/admin/image-reset" && req.method === "POST") {
        for (const f of [IMG_FILE, IMG_META]) { try { fs.unlinkSync(f); } catch {} }
        saveCfg({ ...getCfg(), imgv: Date.now() });
        return redirect(res, "/admin?saved=1");
      }

      if (p === "/admin/logout" && req.method === "POST")
        return redirect(res, "/admin", { "Set-Cookie": cookie(req, "", 0) });
    }

    res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found");
  } catch (e) {
    if (e && e.code === 413) { res.writeHead(413); return res.end("too big"); }
    console.error(e); res.writeHead(500); res.end("error");
  }
});
server.listen(PORT, "0.0.0.0", () => console.log("landing on :" + PORT));
