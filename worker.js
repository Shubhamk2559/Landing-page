// Instatime landing page + admin panel (Cloudflare Worker)
// Needs: KV binding named  KV   and secret  ADMIN_PASSWORD
// Optional secret: SESSION_SECRET (random string)

const DEFAULTS = {
  title: "Desi Baddie",
  text: "Your private collection is just one tap away.",
  button: "Open on Telegram",
  botLink: "https://t.me/YOUR_BOT_USERNAME",
  channelName: "Our Channel",
  channelLink: "",
  supportText: "Support",
  supportLink: "",
  fine: "18+ only. By continuing you confirm you are an adult.",
  imgv: 0,
};

const FIELDS = [
  ["title", "Title", 60],
  ["text", "Text", 200],
  ["button", "Bot button text", 40],
  ["botLink", "Bot link (https://t.me/...)", 300],
  ["channelName", "Channel name", 60],
  ["channelLink", "Channel link (khali = box hide)", 300],
  ["supportText", "Support text", 40],
  ["supportLink", "Support link (khali = hide)", 300],
  ["fine", "Neeche chhota text", 200],
];
const URL_FIELDS = ["botLink", "channelLink", "supportLink"];

const enc = new TextEncoder();
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function safeUrl(u) {
  u = String(u || "").trim();
  return /^(https?:\/\/|tg:\/\/)[^\s<>"']+$/i.test(u) ? u : "";
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const secretOf = (env) => env.SESSION_SECRET || env.ADMIN_PASSWORD;

async function makeSession(env) {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  return `${exp}.${await hmac(secretOf(env), "sess" + exp)}`;
}
async function isAdmin(req, env) {
  const m = (req.headers.get("Cookie") || "").match(/(?:^|;\s*)sess=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEq(sig, await hmac(secretOf(env), "sess" + exp));
}

async function getCfg(env) {
  let saved = {};
  try {
    const raw = await env.KV.get("config");
    if (raw) saved = JSON.parse(raw);
  } catch {}
  return { ...DEFAULTS, ...saved };
}

const html = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...headers } });
const redirect = (to, headers = {}) => new Response(null, { status: 303, headers: { Location: to, ...headers } });

const PLANE = (s) =>
  `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path fill="#fff" d="M21.9 3.6 2.8 10.9c-1.3.5-1.3 1.3-.2 1.6l4.9 1.5 1.9 5.8c.2.6.1.8.7.8.4 0 .6-.2.9-.5l2.3-2.3 4.8 3.5c.9.5 1.5.2 1.7-.8l3.2-15.1c.3-1.2-.5-1.8-1.4-1.4ZM8.5 13.6l9.9-6.2c.5-.3.9-.1.5.2l-8.1 7.3-.3 3.3-2-4.6Z"/></svg>`;

const FONT = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+Bhai+2:wght@400;500;600;700;800&display=swap" rel="stylesheet">`;

const BASE_CSS = `
:root{--sky:#87cefa;--sky2:#5bb7ef;--sky-d:#2b8fd8;--ink:#12354d;--muted:#4d7088;--line:#b5defa;--bg1:#eaf6fe;--bg2:#c9e8fb}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;min-height:100%}
body{min-height:100vh;color:var(--ink);font-family:"Baloo Bhai 2",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:500;
line-height:1.4;background:linear-gradient(180deg,var(--bg1),var(--bg2)) fixed;overflow-x:hidden;position:relative}
.sky{position:fixed;inset:0 0 auto 0;height:340px;pointer-events:none;z-index:0;
background:linear-gradient(180deg,#9bd7fa 0%,rgba(155,215,250,.55) 45%,rgba(234,246,254,0) 100%)}
.sky i{position:absolute;border-radius:50%;background:#fff;opacity:.55}
.sky i:nth-child(1){width:150px;height:46px;left:-40px;top:70px}
.sky i:nth-child(2){width:110px;height:34px;right:-24px;top:120px;opacity:.45}
.sky i:nth-child(3){width:80px;height:26px;left:62%;top:36px;opacity:.35}
main{position:relative;z-index:1;max-width:420px;margin:0 auto;display:flex;flex-direction:column;align-items:center;
padding:max(34px,env(safe-area-inset-top)) 18px max(26px,env(safe-area-inset-bottom))}
.card{width:100%;padding:22px 20px;border-radius:26px;background:#fff;border:1px solid var(--line);text-align:center;
box-shadow:0 14px 36px rgba(43,143,216,.16);animation:up .55s .08s ease both}
h1{margin:0;font-weight:800;font-size:clamp(2rem,9.6vw,2.55rem);line-height:1.08;letter-spacing:-.2px;color:var(--ink)}
h1 span{background:linear-gradient(100deg,#4db3f0,#1f7cc6);-webkit-background-clip:text;background-clip:text;color:transparent}
.btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:13px 18px 14px;border-radius:15px;border:0;cursor:pointer;
color:#fff;text-decoration:none;font-family:inherit;font-weight:700;font-size:1.24rem;line-height:1.2;background:linear-gradient(180deg,#4db3f0,#2b8fd8);
box-shadow:0 8px 18px rgba(43,143,216,.32)}
.btn:active{transform:translateY(1px);box-shadow:0 4px 10px rgba(43,143,216,.3)}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

const LANDING_CSS = `
.ringwrap{width:min(46vw,170px);aspect-ratio:1;border-radius:50%;padding:5px;background:#fff;
box-shadow:0 0 0 5px var(--sky2),0 16px 34px rgba(35,120,180,.25);position:relative;z-index:2;animation:up .5s ease both}
.ring{width:100%;height:100%;border-radius:50%;overflow:hidden;background:#dff1fd}
.ring img{width:100%;height:100%;object-fit:cover;display:block}
.card{margin-top:-62px;padding:78px 20px 22px}
.noimg .card{margin-top:0;padding-top:26px}
.sub{margin:6px auto 0;max-width:330px;color:var(--muted);font-weight:500;font-size:1.08rem;line-height:1.35}
.div{display:flex;align-items:center;gap:10px;margin:18px 0 10px;color:#5f819a;font-size:.86rem;font-weight:700;letter-spacing:1.6px;text-transform:uppercase}
.div:before,.div:after{content:"";flex:1;height:1px;background:var(--line)}
.ch{display:flex;align-items:center;gap:13px;padding:12px 14px;border-radius:16px;text-decoration:none;text-align:left;
color:var(--ink);background:#f1f9ff;border:1px solid var(--line)}
.ch:active{background:#e3f3fe}
.ch .ic{flex:none;width:46px;height:46px;border-radius:13px;display:grid;place-items:center;background:var(--sky2)}
.ch .tx{flex:1;min-width:0}
.ch b{display:block;font-size:1.2rem;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ch small{display:block;margin-top:1px;color:var(--muted);font-size:.92rem;font-weight:500;line-height:1.2}
.ch .go{flex:none;color:var(--sky-d);font-size:1.7rem;line-height:1;font-weight:700}
.on{margin-top:16px;color:var(--muted);font-size:1rem;font-weight:600}
.on b{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--sky-d);margin-right:8px;vertical-align:1px}
.sup{display:inline-block;margin-top:6px;color:var(--muted);font-size:1rem;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.fine{margin-top:12px;color:#6c8ca3;font-size:.86rem;font-weight:400;text-align:center}
`;

function landing(c) {
  const [first = "", ...restArr] = String(c.title || "").trim().split(/\s+/);
  const t1 = esc(first), t2 = esc(restArr.join(" "));
  const titleHtml = t2 ? `${t1} <span>${t2}</span>` : `<span>${t1}</span>`;
  const text = esc(c.text);
  const bot = safeUrl(c.botLink) || "#";
  const ch = safeUrl(c.channelLink);
  const sup = safeUrl(c.supportLink);
  const hasImg = !!c.imgv;

  const imgTag = hasImg
    ? `<div class="ringwrap"><div class="ring"><img src="/img?v=${esc(c.imgv)}" alt="" width="170" height="170"></div></div>`
    : "";
  const chan = ch
    ? `<div class="div">Official channel</div>
<a class="ch" href="${esc(ch)}" target="_blank" rel="noopener"><span class="ic">${PLANE(22)}</span>
<span class="tx"><b>${esc(c.channelName || "Our Channel")}</b><small>Tap to join</small></span><span class="go">&rsaquo;</span></a>`
    : "";
  const supHtml = sup
    ? `<a class="sup" href="${esc(sup)}" target="_blank" rel="noopener">${esc(c.supportText || "Support")}</a>`
    : "";

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#9bd7fa">
<title>${t1} ${t2} - Telegram Bot</title>
<meta name="description" content="${text}">
<meta property="og:title" content="${t1} ${t2} - Telegram Bot"><meta property="og:description" content="${text}">
${FONT}
<style>${BASE_CSS}${LANDING_CSS}</style></head>
<body class="${hasImg ? "" : "noimg"}"><div class="sky"><i></i><i></i><i></i></div>
<main>
${imgTag}
<section class="card">
<h1>${titleHtml}</h1>
<p class="sub">${text}</p>
${chan}
<div class="div">Telegram bot</div>
<a class="btn" href="${esc(bot)}">${PLANE(21)}<span>${esc(c.button)}</span></a>
</section>
<div class="on"><b></b>Always Online</div>
${supHtml}
<div class="fine">${esc(c.fine)}</div>
</main></body></html>`;
}

const ADMIN_CSS = `
.card{text-align:left;margin-top:0}
h1{font-size:1.9rem;text-align:center}
label{display:block;margin:14px 0 4px;font-weight:700;font-size:.95rem;color:var(--muted)}
input[type=text],input[type=password]{width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:#f1f9ff;
font-family:inherit;font-size:1.05rem;color:var(--ink);outline:none}
input:focus{border-color:var(--sky-d)}
.btn{margin-top:18px}
.ghost{background:#fff;color:var(--sky-d);border:1px solid var(--line);box-shadow:none;font-size:1.05rem}
.msg{padding:10px 12px;border-radius:12px;margin:12px 0 0;font-weight:600;font-size:.98rem}
.ok{background:#e4f7ea;color:#1c6b3a}.err{background:#fdeaea;color:#a32d2d}
hr{border:0;border-top:1px solid var(--line);margin:22px 0 6px}
.pre{width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid var(--sky2);display:block;margin:10px 0}
.row{display:flex;gap:10px}.row form{flex:1}
`;

const adminShell = (inner) =>
  html(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><title>Admin</title>${FONT}
<style>${BASE_CSS}${ADMIN_CSS}</style></head>
<body><div class="sky"><i></i><i></i><i></i></div><main>${inner}</main></body></html>`,
    200,
    { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY" }
  );

function loginPage(msg = "") {
  return adminShell(`<section class="card"><h1>Admin <span>Login</span></h1>
${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}
<form method="post" action="/admin/login">
<label>Password</label><input type="password" name="password" autocomplete="current-password" required autofocus>
<button class="btn" type="submit">Login</button></form></section>`);
}

function panelPage(c, note = "", isErr = false) {
  const fields = FIELDS.map(
    ([k, label, max]) =>
      `<label>${esc(label)}</label><input type="text" name="${k}" maxlength="${max}" value="${esc(c[k])}">`
  ).join("");
  return adminShell(`<section class="card"><h1>Admin <span>Panel</span></h1>
${note ? `<div class="msg ${isErr ? "err" : "ok"}">${esc(note)}</div>` : ""}
<form method="post" action="/admin/save">${fields}
<button class="btn" type="submit">Save</button></form>
<hr>
<label>Image (circle wali)</label>
${c.imgv ? `<img class="pre" src="/img?v=${esc(c.imgv)}" alt="">` : `<div style="color:var(--muted)">Abhi koi image nahi</div>`}
<input type="file" id="file" accept="image/*" style="margin-top:8px;font-family:inherit">
${c.imgv ? `<form method="post" action="/admin/image-delete"><button class="btn ghost" type="submit">Image hatao</button></form>` : ""}
<hr>
<div class="row"><form method="get" action="/"><button class="btn ghost" type="submit">Page dekho</button></form>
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
        .then(function(r){ if(r.ok) location.href='/admin?saved=1'; else alert('Upload fail ho gaya'); });
    },'image/jpeg',0.85);
  };
  img.src=URL.createObjectURL(f);
});
</script>`);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, "") || "/";

    if (p === "/favicon.ico") return new Response(null, { status: 204 });

    // ---------- public ----------
    if (p === "/" && req.method === "GET") {
      if (!env.KV) return html("KV binding missing. Worker settings > Bindings mein KV add karo (name: KV).", 500);
      return html(landing(await getCfg(env)), 200, { "Cache-Control": "public, max-age=30" });
    }

    if (p === "/img" && req.method === "GET") {
      const { value, metadata } = await env.KV.getWithMetadata("image", "arrayBuffer");
      if (!value) return new Response("Not found", { status: 404 });
      return new Response(value, {
        headers: { "Content-Type": (metadata && metadata.type) || "image/jpeg", "Cache-Control": "public, max-age=86400" },
      });
    }

    // ---------- admin ----------
    if (p === "/admin" || p.startsWith("/admin/")) {
      if (!env.KV || !env.ADMIN_PASSWORD)
        return html("Setup adhura hai: KV binding (name: KV) aur secret ADMIN_PASSWORD dono add karo.", 500);

      if (p === "/admin/login" && req.method === "POST") {
        const ip = req.headers.get("CF-Connecting-IP") || "x";
        const failKey = "fail:" + ip;
        const fails = Number(await env.KV.get(failKey)) || 0;
        if (fails >= 5) return loginPage("Bahut zyada galat try. 15 minute baad dobara try karo.");
        const pw = String((await req.formData()).get("password") || "");
        const ok = safeEq(await hmac("pw", pw), await hmac("pw", env.ADMIN_PASSWORD));
        if (!ok) {
          await env.KV.put(failKey, String(fails + 1), { expirationTtl: 900 });
          return loginPage("Galat password");
        }
        await env.KV.delete(failKey);
        return redirect("/admin", {
          "Set-Cookie": `sess=${await makeSession(env)}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`,
        });
      }

      if (!(await isAdmin(req, env))) return loginPage();

      if (p === "/admin" && req.method === "GET") {
        return panelPage(await getCfg(env), url.searchParams.get("saved") ? "Save ho gaya ✔" : "");
      }

      if (p === "/admin/save" && req.method === "POST") {
        const form = await req.formData();
        const cur = await getCfg(env);
        const next = { ...cur };
        for (const [k, , max] of FIELDS) {
          let v = String(form.get(k) ?? "").trim().slice(0, max);
          if (URL_FIELDS.includes(k) && v && !safeUrl(v))
            return panelPage({ ...cur, ...Object.fromEntries(form) }, `"${k}" link https:// se start hona chahiye`, true);
          next[k] = v;
        }
        await env.KV.put("config", JSON.stringify(next));
        return redirect("/admin?saved=1");
      }

      if (p === "/admin/image" && req.method === "POST") {
        const type = (req.headers.get("Content-Type") || "").split(";")[0];
        if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return new Response("bad type", { status: 400 });
        const buf = await req.arrayBuffer();
        if (buf.byteLength > 2 * 1024 * 1024) return new Response("too big", { status: 413 });
        await env.KV.put("image", buf, { metadata: { type } });
        const cfg = await getCfg(env);
        cfg.imgv = Date.now();
        await env.KV.put("config", JSON.stringify(cfg));
        return new Response("ok");
      }

      if (p === "/admin/image-delete" && req.method === "POST") {
        await env.KV.delete("image");
        const cfg = await getCfg(env);
        cfg.imgv = 0;
        await env.KV.put("config", JSON.stringify(cfg));
        return redirect("/admin?saved=1");
      }

      if (p === "/admin/logout" && req.method === "POST") {
        return redirect("/admin", { "Set-Cookie": "sess=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
      }
    }

    return new Response("Not found", { status: 404 });
  },
};
