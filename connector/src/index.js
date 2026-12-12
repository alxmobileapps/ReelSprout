/* ReelSprout connector: lets Claude plan a promo video and hand it to the ReelSprout app.
   Only the plan (text) is stored here, for 7 days. Screenshots and clips never leave the user's phone. */

const PKG = 'com.alxmobileapps.reelsprout';
const PLAY = 'https://play.google.com/store/apps/details?id=' + PKG;
const APPSTORE = 'https://apps.apple.com/app/id6845348800';
const PRIVACY = 'https://alxmobileapps.github.io/privacy/reelsprout.html';
const TTL = 7 * 24 * 3600;

const E = {
  theme: ['pop', 'clean', 'night'],
  font: ['poppins', 'montserrat', 'fredoka', 'righteous', 'bebas', 'anton', 'bangers', 'luckiest', 'blackops', 'press', 'marker', 'pacifico'],
  text_animation: ['fadeUp', 'pop', 'bounce', 'typewriter', 'words', 'wave', 'slide', 'flip', 'zoomBlur', 'glitch', 'neon', 'sweep', 'none'],
  transition: ['fade', 'slide', 'zoom', 'wipe', 'whip', 'flash', 'spin', 'none'],
  music: ['beat', 'happy', 'chill', 'electro', 'cinematic', 'none'],
  format: ['9x16', '4x5', '1x1', '16x9'],
  layout: ['textTop', 'textBottom', 'imgLeft', 'imgRight', 'overlay', 'full'],
  photo_motion: ['rise', 'pop', 'fade', 'slide', 'drop', 'flip', 'stardust', 'rainbow', 'confetti', 'roll', 'all'],
  idle_motion: ['none', 'wiggle', 'jump', 'float', 'pulse', 'shuffle', 'popout', 'tilt3d', 'glow'],
  arrangement: ['aligned', 'fan', 'center', 'stack', 'stagger', 'alternate'],
  hand: ['finger', 'cartoon', 'dot', 'off'],
  kind: ['image', 'clip'],
};

const TOOL = {
  name: 'create_promo_draft',
  title: 'Create a ReelSprout promo video draft',
  description:
`Plans a short promo video for a mobile app and returns a link that opens the plan in the ReelSprout phone app, where the user picks the same screenshots and clips from their phone, previews and exports the video. Use it when the user asks for a promo, marketing or app-store video made with ReelSprout from screenshots or screen recordings they attached.

How to fill it:
- Look at every screenshot or clip the user attached. Make one scene per screenshot (or group 2-3 related screenshots in one scene), in an order that tells a story: hook first, best features next.
- For every image, copy into "clues" 2-6 short pieces of text that are clearly visible on that screenshot, exactly as written (titles, button labels, numbers). The app reads the user's files on the phone and uses these clues to match each file to its scene, so they must be really on the image and differ between screenshots.
- "pop_out": short texts visible on the screenshot worth highlighting (a score, a badge, a price); use with idle_motion "popout".
- Captions: short and punchy, max about 45 characters, in the user's language. Don't repeat the app name or tagline as a caption.
- Vary layouts and motions between scenes. The user can still change everything in the app.
- After calling, give the user the link and tell them: open it on the phone that has the screenshots, then pick the same files in ReelSprout.`,
  inputSchema: {
    type: 'object',
    properties: {
      app_name: { type: 'string', description: 'App name shown on the opening scene' },
      tagline: { type: 'string', description: 'One short line under the app name' },
      cta: { type: 'string', description: 'Button text on the end scene, e.g. "Get it on Google Play"' },
      end_line: { type: 'string', description: 'Small line under the end button; empty for none' },
      format: { type: 'string', enum: E.format, description: '9x16 for Reels/Shorts/TikTok (default)' },
      theme: { type: 'string', enum: E.theme },
      colors: { type: 'object', description: 'Background gradient picked from the app\'s brand colours', properties: { c1: { type: 'string', description: 'hex like #ff4d6d' }, c2: { type: 'string', description: 'hex' } } },
      font: { type: 'string', enum: E.font },
      text_animation: { type: 'string', enum: E.text_animation },
      transition: { type: 'string', enum: E.transition },
      music: { type: 'string', enum: E.music },
      scenes: {
        type: 'array', minItems: 1, maxItems: 8,
        items: {
          type: 'object',
          properties: {
            caption: { type: 'string' },
            layout: { type: 'string', enum: E.layout },
            photo_motion: { type: 'string', enum: E.photo_motion, description: 'How the screenshot enters' },
            idle_motion: { type: 'string', enum: E.idle_motion, description: 'Movement after it lands; popout lifts the pop_out texts' },
            arrangement: { type: 'string', enum: E.arrangement, description: 'For 2-3 items in a scene' },
            duration: { type: 'number', description: 'Seconds for image scenes, 1.5-8' },
            hand: { type: 'string', enum: E.hand, description: 'For clips: how taps are shown' },
            items: {
              type: 'array', minItems: 1, maxItems: 3,
              items: {
                type: 'object',
                properties: {
                  kind: { type: 'string', enum: E.kind },
                  description: { type: 'string', description: 'What this screenshot or clip shows, so the user recognises it' },
                  clues: { type: 'array', items: { type: 'string' }, maxItems: 6, description: 'Exact texts visible on it, used to match the file' },
                  pop_out: { type: 'array', items: { type: 'string' }, maxItems: 3 },
                  hide_status_bar: { type: 'boolean' },
                },
                required: ['description', 'clues'],
              },
            },
          },
          required: ['caption', 'items'],
        },
      },
    },
    required: ['app_name', 'scenes'],
  },
  annotations: { title: 'Create a ReelSprout promo video draft', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
};

const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
const pick = (v, list, d) => (list.includes(v) ? v : d);
const hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '');
const strs = (a, n, len) => (Array.isArray(a) ? a.map(x => str(x, len)).filter(Boolean).slice(0, n) : []);

function clean(a) {
  const scenes = (Array.isArray(a.scenes) ? a.scenes : []).slice(0, 8).map(s => ({
    caption: str(s.caption, 80),
    layout: pick(s.layout, E.layout, ''),
    photo_motion: pick(s.photo_motion, E.photo_motion, ''),
    idle_motion: pick(s.idle_motion, E.idle_motion, ''),
    arrangement: pick(s.arrangement, E.arrangement, ''),
    duration: typeof s.duration === 'number' ? Math.min(8, Math.max(1.5, s.duration)) : 0,
    hand: pick(s.hand, E.hand, ''),
    items: (Array.isArray(s.items) ? s.items : []).slice(0, 3).map(i => ({
      kind: pick(i.kind, E.kind, 'image'),
      description: str(i.description, 160),
      clues: strs(i.clues, 6, 60),
      pop_out: strs(i.pop_out, 3, 40),
      hide_status_bar: !!i.hide_status_bar,
    })),
  })).filter(s => s.items.length);
  return {
    v: 1,
    app_name: str(a.app_name, 40), tagline: str(a.tagline, 80), cta: str(a.cta, 40), end_line: typeof a.end_line === 'string' ? str(a.end_line, 50) : null,
    format: pick(a.format, E.format, '9x16'), theme: pick(a.theme, E.theme, ''),
    colors: a.colors && hex(a.colors.c1) && hex(a.colors.c2) ? { c1: hex(a.colors.c1), c2: hex(a.colors.c2) } : null,
    font: pick(a.font, E.font, ''), text_animation: pick(a.text_animation, E.text_animation, ''), transition: pick(a.transition, E.transition, ''), music: pick(a.music, E.music, ''),
    scenes,
  };
}

const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const code = () => { const b = crypto.getRandomValues(new Uint8Array(6)); return [...b].map(x => ABC[x % ABC.length]).join(''); };

/* light limit per worker instance: 30 drafts an hour from one address */
const HITS = new Map();
function limited(ip) { const now = Date.now(), h = (HITS.get(ip) || []).filter(t => now - t < 3600e3); if (h.length >= 30) return true; h.push(now); HITS.set(ip, h); if (HITS.size > 5000) HITS.clear(); return false; }

async function callTool(args, env, req, origin) {
  const d = clean(args || {});
  if (!d.app_name) return err('app_name is required.');
  if (!d.scenes.length) return err('Add at least one scene with at least one item.');
  if (limited(req.headers.get('cf-connecting-ip') || '?')) return err('Too many drafts from here in the last hour. Try again later.');
  let c; for (let k = 0; k < 4; k++) { c = code(); if (!(await env.DRAFTS.get('d:' + c))) break; }
  d.created = new Date().toISOString();
  await env.DRAFTS.put('d:' + c, JSON.stringify(d), { expirationTtl: TTL });
  const url = `${origin}/d/${c}`, n = d.scenes.reduce((a, s) => a + s.items.length, 0);
  const text =
`Draft ready: ${url}
Code: RS-${c} (works for 7 days)

${d.scenes.length} scene${d.scenes.length > 1 ? 's' : ''}, ${n} screenshot${n > 1 ? 's' : ''}/clip${n > 1 ? 's' : ''} to pick.
Tell the user: open the link on the phone that has the screenshots (or type the code in ReelSprout › Import from Claude), then pick the same ${n} file${n > 1 ? 's' : ''}. ReelSprout matches them to the scenes and builds the video; they can change anything before exporting. Get ReelSprout: Android ${PLAY} · iPhone ${APPSTORE}`;
  return { content: [{ type: 'text', text }], structuredContent: { url, code: 'RS-' + c, scenes: d.scenes.length, files_to_pick: n, expires_in_days: 7 } };
}
const err = m => ({ content: [{ type: 'text', text: m }], isError: true });

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
async function rpc(msg, env, req, origin) {
  const { id, method, params } = msg || {};
  const ok = result => ({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize': {
      const v = VERSIONS.includes(params && params.protocolVersion) ? params.protocolVersion : VERSIONS[1];
      return ok({ protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'reelsprout', title: 'ReelSprout', version: '1.0.0' },
        instructions: 'ReelSprout turns app screenshots and screen recordings into promo videos on the user\'s phone. Use create_promo_draft after looking at the screenshots the user attached.' });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: [TOOL] });
    case 'tools/call':
      if (!params || params.name !== TOOL.name) return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool' } };
      try { return ok(await callTool(params.arguments, env, req, origin)); } catch (e) { return ok(err('Could not save the draft. Please try again.')); }
    default:
      if (id === undefined || id === null) return null;
      return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
  }
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type, mcp-protocol-version, mcp-session-id, authorization', 'access-control-expose-headers': 'mcp-session-id' };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...h } });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page(title, body) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#fffdf3;color:#12322b}main{max-width:460px;margin:0 auto;padding:32px 20px;text-align:center}
h1{font-size:24px;margin:8px 0}p{margin:8px 0;color:#3d5a52}.code{font:800 34px/1 ui-monospace,Menlo,monospace;letter-spacing:4px;background:#fff;border:2px dashed #2f8f12;border-radius:14px;padding:16px;margin:18px 0}
.btn{display:block;background:#2f8f12;color:#fff;text-decoration:none;font-weight:700;border-radius:14px;padding:16px;margin:12px 0;font-size:18px}.alt{background:#fff;color:#12322b;border:2px solid #d9d2b6}
#qr{display:inline-block;background:#fff;padding:12px;border-radius:12px;margin:8px 0}small{color:#6b7f78}.logo{font-weight:800;color:#2f8f12;font-size:20px}</style></head><body><main>${body}</main></body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function draftPage(c, d, origin) {
  const n = d.scenes.reduce((a, s) => a + s.items.length, 0);
  const q = `c=${c}&h=${encodeURIComponent(origin)}`;
  const intent = `intent://import?${q}#Intent;scheme=reelsprout;package=${PKG};S.browser_fallback_url=${encodeURIComponent(PLAY)};end`;
  return page('Open in ReelSprout', `<div class="logo">🌱 ReelSprout</div><h1>${esc(d.app_name)} promo video</h1>
<p>${d.scenes.length} scene${d.scenes.length > 1 ? 's' : ''} planned by Claude. On your phone, open it in ReelSprout and pick the same ${n} screenshot${n > 1 ? 's' : ''} or clip${n > 1 ? 's' : ''}.</p>
<a class="btn" id="open" href="reelsprout://import?${q}">Open in ReelSprout</a>
<div class="code">RS-${c}</div><p><small>Or open ReelSprout › folder button › <b>Import from Claude</b> and type this code.</small></p>
<div id="desk" hidden><p>On a computer? Scan this with your phone:</p><div id="qr"></div></div>
<p>Don't have the app yet?</p><a class="btn alt" href="${PLAY}">Get it on Google Play</a><a class="btn alt" href="${APPSTORE}">Download on the App Store</a>
<p><small>This link works for 7 days. Only the plan is stored; your screenshots stay on your phone. <a href="${PRIVACY}">Privacy</a></small></p>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
<script>const ua=navigator.userAgent,android=/Android/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua);if(android)document.getElementById('open').href=${JSON.stringify(intent)};
if(!android&&!ios){document.getElementById('desk').hidden=false;try{new QRCode(document.getElementById('qr'),{text:location.href,width:180,height:180})}catch(e){}}</script>`);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), origin = u.origin, p = u.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    if (p === '/mcp') {
      if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST', ...CORS } });
      let body; try { body = await req.json(); } catch { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
      if (Array.isArray(body)) { const out = (await Promise.all(body.map(m => rpc(m, env, req, origin)))).filter(Boolean); return out.length ? json(out) : new Response(null, { status: 202, headers: CORS }); }
      const r = await rpc(body, env, req, origin); return r ? json(r) : new Response(null, { status: 202, headers: CORS });
    }

    let m = p.match(/^\/api\/d\/(?:RS-)?([A-Z0-9]{6})$/i);
    if (m && req.method === 'GET') { const v = await env.DRAFTS.get('d:' + m[1].toUpperCase()); return v ? new Response(v, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } }) : json({ error: 'not_found' }, 404); }

    m = p.match(/^\/d\/(?:RS-)?([A-Z0-9]{6})$/i);
    if (m) { const c = m[1].toUpperCase(), v = await env.DRAFTS.get('d:' + c);
      return v ? draftPage(c, JSON.parse(v), origin) : page('Draft not found', '<div class="logo">🌱 ReelSprout</div><h1>This draft has expired</h1><p>Drafts last 7 days. Ask Claude to make it again.</p>'); }

    if (p === '/') return page('ReelSprout for Claude', `<div class="logo">🌱 ReelSprout</div><h1>ReelSprout connector for Claude</h1><p>Ask Claude for a promo video of your app from your screenshots. Claude plans the scenes; ReelSprout builds the video on your phone.</p>
<p>Connector URL:</p><div class="code" style="font-size:16px;letter-spacing:0">${esc(origin)}/mcp</div><a class="btn alt" href="${PLAY}">ReelSprout on Google Play</a><a class="btn alt" href="${APPSTORE}">ReelSprout on the App Store</a><p><small><a href="${PRIVACY}">Privacy</a></small></p>`);

    return new Response('Not found', { status: 404 });
  },
};
