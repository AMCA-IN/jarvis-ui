/*
 * Jarvis UI for OpenJarvis - browser bridge
 * Copyright (c) 2026 MASVAG. Free for noncommercial use (PolyForm Noncommercial 1.0.0).
 * Credits: Mathews, Saarang, Vighnesh. Keep this notice. See LICENSE.
 */
const BASE = "http://127.0.0.1:8000";
const isJarvis = t => (t.url || "").startsWith("http://localhost:8000") || (t.url || "").startsWith(BASE);

// Runs INSIDE the web page (must be self-contained).
function pageCtl(op, arg, n) {
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight; };
  const RISKY = /\b(delete|remove|install|uninstall|buy|sell|pay|purchase|order|checkout|subscribe|send|post|submit|confirm|unfollow|block|log ?out|sign ?out|report)\b/i;
  const nextItem = dir => {
    if (location.hostname.includes("youtube.com") && location.pathname.startsWith("/shorts")) {
      const b = document.querySelector(dir > 0 ? "#navigation-button-down button" : "#navigation-button-up button");
      if (b) { b.click(); return "shorts " + (dir > 0 ? "next" : "previous"); }
    }
    const v = [...document.querySelectorAll("video")].find(v => { const r = v.getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .4; });
    let el = v;
    while (el && el !== document.body && el !== document.documentElement) {
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 10) break;
      el = el.parentElement;
    }
    const sc = (el && el !== document.body && el !== document.documentElement) ? el : document.scrollingElement;
    sc.scrollBy({ top: dir * innerHeight * .95, behavior: "smooth" });
    return "scrolled to the " + (dir > 0 ? "next" : "previous") + " item";
  };
  if (op === "scroll") {
    const sc = document.scrollingElement;
    if (arg === "top") sc.scrollTo({ top: 0, behavior: "smooth" });
    else if (arg === "bottom") sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
    else sc.scrollBy({ top: (arg === "up" ? -1 : 1) * innerHeight * .85, behavior: "smooth" });
    return "scrolled " + arg;
  }
  if (op === "next") return nextItem(1);
  if (op === "prev") return nextItem(-1);
  if (op === "auto") {
    if (window.__jvAuto) { clearInterval(window.__jvAuto); window.__jvAuto = null; }
    if (arg !== "on") return "auto-advance off";
    if (!(location.pathname.startsWith("/shorts") || /instagram|tiktok|facebook/.test(location.hostname)))
      return "auto-advance only works on YouTube Shorts, Instagram, TikTok and Facebook reels";
    let lastAdv = 0;
    window.__jvAuto = setInterval(() => {
      const v = [...document.querySelectorAll("video")].find(v => { const r = v.getBoundingClientRect(); return r.height > 100 && r.top < innerHeight * .6 && r.bottom > innerHeight * .4; });
      if (!v || !isFinite(v.duration) || v.duration < 2) return;
      if ((v.ended || v.duration - v.currentTime < .5) && Date.now() - lastAdv > 2500) { lastAdv = Date.now(); setTimeout(() => nextItem(1), 500); } // half a second pause
    }, 250);
    return "auto-advance on: moves to the next video when each one ends";
  }
  if (op === "read") {
    let out = document.title + "\n";
    if (location.hostname.includes("discord.com")) {
      const un = [...document.querySelectorAll('[aria-label*="unread" i]')].map(a => a.getAttribute("aria-label")).slice(0, 40);
      const msgs = document.querySelector('[data-list-id="chat-messages"]') || document.querySelector('[class*="messagesWrapper"]');
      out += "UNREAD CHANNELS/SERVERS:\n" + (un.join("\n") || "(none found)") + "\n\nMESSAGES IN THE OPEN CHANNEL (latest at the bottom):\n" + (msgs ? msgs.innerText.slice(-5000) : "(none visible)");
    } else out += (document.querySelector("main") || document.body).innerText;
    return out.replace(/\n{3,}/g, "\n\n").slice(0, 7000);
  }
  if (op === "click") {
    const q = arg.toLowerCase();
    const label = e => ((e.getAttribute("aria-label") || "") + " " + (e.innerText || "")).trim();
    const els = [...document.querySelectorAll('a,button,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="treeitem"],li,[aria-label]')].filter(vis);
    const hit = els.filter(e => label(e).toLowerCase().includes(q)).sort((a, b) => label(a).length - label(b).length)[0];
    if (!hit) return "nothing visible matches '" + arg + "'";
    if (RISKY.test(label(hit)) && n !== 1) return "RISKY:" + label(hit).slice(0, 60);
    hit.click();
    return "clicked: " + label(hit).slice(0, 60);
  }
  if (op === "media") {
    const v = [...document.querySelectorAll("video")].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
    if (!v) return "no video found on this page";
    if (arg === "pause") v.pause(); else if (arg === "play") v.play(); else if (arg === "toggle") { v.paused ? v.play() : v.pause(); }
    else if (arg === "fwd") v.currentTime += (n || 10); else if (arg === "back") v.currentTime -= (n || 10);
    else if (arg === "mute") v.muted = true; else if (arg === "unmute") v.muted = false;
    else if (arg === "restart") { v.currentTime = 0; v.play(); }
    else if (arg === "speed") v.playbackRate = n || 1;
    else if (arg === "volup") v.volume = Math.min(1, v.volume + .1); else if (arg === "voldown") v.volume = Math.max(0, v.volume - .1);
    else return "unknown media action";
    return "done: " + arg;
  }
  if (op === "key") {
    const map = { space: [" ", "Space"], f: ["f", "KeyF"], k: ["k", "KeyK"], m: ["m", "KeyM"], escape: ["Escape", "Escape"], left: ["ArrowLeft", "ArrowLeft"], right: ["ArrowRight", "ArrowRight"], up: ["ArrowUp", "ArrowUp"], down: ["ArrowDown", "ArrowDown"], enter: ["Enter", "Enter"] };
    const k = map[String(arg).toLowerCase()] || [arg, arg];
    for (const type of ["keydown", "keyup"]) (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { key: k[0], code: k[1], bubbles: true }));
    return "pressed " + arg;
  }
  if (op === "ytclick") {
    const fire = el => {
      const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 };
      for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
        try { el.dispatchEvent(t.startsWith("pointer") && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerType: "mouse", isPrimary: true }, o)) : new MouseEvent(t, o)); } catch (e) {}
      }
    };
    const CARD = "ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,yt-lockup-view-model,ytd-rich-grid-media,ytd-playlist-video-renderer,ytm-shorts-lockup-view-model,ytd-reel-item-renderer";
    const byHref = new Map();
    for (const a of document.querySelectorAll("a[href*='/watch?v='],a[href^='/shorts/'],a[href*='youtube.com/shorts/']")) {
      const r = a.getBoundingClientRect(); if (r.width < 30 || r.height < 16 || r.bottom < 0 || r.top > innerHeight) continue;
      if (a.closest("#guide,ytd-guide-renderer,#masthead,ytd-mini-guide-renderer,tp-yt-app-drawer")) continue;
      const h = a.getAttribute("href"), card = a.closest(CARD);
      const txt = ((a.getAttribute("title") || a.getAttribute("aria-label") || a.innerText || "") + " " + (card ? card.innerText.split("\n").slice(0, 3).join(" ") : "")).trim();
      const e = byHref.get(h);
      if (!e) byHref.set(h, { a, t: txt, area: r.width * r.height });
      else { if (r.width * r.height > e.area) { e.a = a; e.area = r.width * r.height; } if (txt.length > e.t.length) e.t = txt; }
    }
    const list = [...byHref.values()].map(x => { const r = x.a.getBoundingClientRect(); return Object.assign(x, { top: r.top, left: r.left, cy: r.top + r.height / 2, full: r.top >= 0 && r.bottom <= innerHeight }); })
      .sort((p, q) => Math.round(p.top / 60) - Math.round(q.top / 60) || p.left - q.left);
    let pick = null;
    if (arg) pick = list.find(x => x.t.toLowerCase().includes(arg.toLowerCase()));
    if (!pick && n > 0) pick = list[n - 1];
    if (!pick && !arg && !n) pick = list.filter(x => x.full).sort((p, q) => Math.abs(p.cy - innerHeight / 2) - Math.abs(q.cy - innerHeight / 2))[0] || list[0];
    if (!pick) return "no video thumbnails visible on this page (" + list.length + " found). Try scrolling first.";
    pick.a.scrollIntoView({ block: "nearest" }); fire(pick.a);
    return "opened: " + (pick.t || pick.a.getAttribute("href")).replace(/\s+/g, " ").slice(0, 80);
  }
  if (op === "transcript") return (async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const grab = () => [...document.querySelectorAll("ytd-transcript-segment-renderer .segment-text,transcript-segment-view-model .yt-core-attributed-string,ytd-transcript-segment-renderer yt-formatted-string")].map(e => e.textContent.trim()).filter(Boolean).join(" ");
    let t = grab();
    if (!t) {
      const ex = document.querySelector("#description-inline-expander #expand,tp-yt-paper-button#expand"); if (ex) { try { ex.click(); } catch (e) {} await sleep(400); }
      const btn = [...document.querySelectorAll("button,ytd-button-renderer")].find(b => /show transcript/i.test((b.getAttribute("aria-label") || "") + " " + (b.innerText || "")));
      if (btn) { try { btn.click(); } catch (e) {} for (let i = 0; i < 9 && !t; i++) { await sleep(400); t = grab(); } }
    }
    const d = document.querySelector("#description-inline-expander,#description");
    const meta = document.title + "\n" + (d ? d.innerText.slice(0, 1200) : "");
    return t ? meta + "\n\nTRANSCRIPT:\n" + t.slice(0, 14000) : meta + "\n\n(no transcript is available for this video, so rely on the title, description and a screenshot)";
  })();
  return "unknown action";
}

async function pickTab(match) {
  const m = (match || "").toLowerCase();
  if (!m) { // the page you are looking at right now, if it is not Jarvis itself
    const cur = (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
    if (cur && /^https?:/.test(cur.url || "") && !isJarvis(cur)) return cur;
  }
  const tabs = (await chrome.tabs.query({})).filter(t => /^https?:/.test(t.url || "") && !isJarvis(t))
    .filter(t => !m || ((t.title || "") + " " + t.url).toLowerCase().includes(m));
  tabs.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
  return tabs[0];
}

async function handle(cmd) {
  const a = cmd.args || {};
  if (cmd.action === "list") return (await chrome.tabs.query({})).map(t => ({ title: t.title, url: t.url }));
  if (cmd.action === "close") {
    const m = (a.match || "").toLowerCase().trim();
    if (!m) return { error: "no match text given" };
    let tabs;
    if (m === "current" || m === "active") tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    else tabs = (await chrome.tabs.query({})).filter(t => ((t.title || "") + " " + (t.url || "")).toLowerCase().includes(m));
    tabs = tabs.filter(t => !isJarvis(t));
    if (tabs.length) await chrome.tabs.remove(tabs.map(t => t.id));
    return { closed: tabs.map(t => t.title) };
  }
  if (cmd.action === "page") {
    const tab = await pickTab(a.match);
    if (!tab) return { error: "no matching web page is open" };
    if (a.op !== "read") { await chrome.tabs.update(tab.id, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); }
    if (a.op === "switch") return { tab: tab.title, result: "switched to this tab" };
    if (a.op === "back" || a.op === "forward" || a.op === "reload") {
      try { if (a.op === "back") await chrome.tabs.goBack(tab.id); else if (a.op === "forward") await chrome.tabs.goForward(tab.id); else await chrome.tabs.reload(tab.id); }
      catch (e) { return { tab: tab.title, result: "nothing to go " + a.op + " to" }; }
      return { tab: tab.title, result: a.op + " done" };
    }
    if (a.op === "look") {
      await new Promise(r => setTimeout(r, 300));
      const url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 55 });
      return { tab: tab.title, image: url.split(",")[1] };
    }
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: pageCtl, args: [a.op, a.arg || "", a.n || 0] });
    return { tab: tab.title, result: res && res.result };
  }
  if (cmd.action === "adskip") return await setAdSkip(!!a.enabled);
  if (cmd.action === "badge") { setArgs([a.state || "off", a.text || "", a.color || "", a.caption || "", a.core || "", a.name || "", a.timers || "[]", a.level || 0, a.reply || "", a.rid || "", 0, a.mini || "core", a.swap || "", a.corner || "tr", a.rstay === 0 ? 0 : (a.rstay || 25)]); await applyBadge(); return { ok: true }; }
  return { error: "unknown action" };
}

// ---- badge, timers, prompt caption, reply and quick buttons shown on the page you are looking at ----
let badgeArgs = ["off"], badgeMin = false, lastActive = Date.now(), panelOpen = false;
const curArgs = () => { const a = badgeArgs.slice(); a[10] = badgeMin ? 1 : 0; return a; };
function setArgs(a) {
  const prev = badgeArgs[0];
  if (a[0] !== "wake" && a[0] !== "off") { badgeMin = false; lastActive = Date.now(); }       // something is happening: show the full badge
  else if (a[0] === "wake" && prev !== "wake") lastActive = Date.now();
  badgeArgs = a;
}
function badgeFn(state, text, color, caption, core, name, timersJson, level, reply, rid, min, miniStyle, swap, corner, rstay) { // runs inside the page
  const ID = "__jv_badge2";
  const o1 = document.getElementById("__jv_badge"); if (o1) o1.remove();
  let root = document.getElementById(ID);
  if (state === "off") { if (root) { clearInterval(root._mt); clearInterval(root._ti); root.remove(); } return; }
  const ST = {
    jarvis: { f: "system-ui,'Segoe UI',sans-serif", up: false, i: "◉", r: "999px", it: false },
    ultron: { f: "Consolas,ui-monospace,monospace", up: true, i: "⬢", r: "4px", it: false },
    friday: { f: "system-ui,'Segoe UI',sans-serif", up: false, i: "✦", r: "999px", it: false },
    neo: { f: "Consolas,ui-monospace,monospace", up: false, i: "▮", r: "2px", it: false },
    noir: { f: "Georgia,'Times New Roman',serif", up: false, i: "◐", r: "999px", it: true }
  }[core] || { f: "system-ui,sans-serif", up: false, i: "●", r: "999px", it: false };
  color = color || "#00e5ff";
  const mk = (tag, css, txt) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt) e.textContent = txt; return e; };

  // a sphere with character: each core gets its own details and a little animation
  const sph = (kind, col, px) => {
    const NS = "http://www.w3.org/2000/svg";
    const w = mk("span", "position:relative;display:inline-block;flex:none;width:" + px + "px;height:" + px + "px;border-radius:50%;pointer-events:none;filter:drop-shadow(0 0 " + Math.round(px / 4) + "px " + col + ")");
    const base = mk("span", "position:absolute;inset:0;border-radius:50%;overflow:hidden;");
    const bg = { jarvis: "radial-gradient(circle at 34% 28%,#fff 0,#bff6ff 12%," + col + " 42%,rgba(0,40,70,.9) 100%)",
      ultron: "radial-gradient(circle at 34% 28%,#ffd0c8 0,#ff6a5c 14%," + col + " 40%,#2a0303 100%)",
      friday: "radial-gradient(circle at 34% 28%,#fff 0,#f4d5ff 12%," + col + " 42%,#3c1466 100%)",
      neo: "radial-gradient(circle at 34% 28%,#dcffe6 0,#7dffa8 12%," + col + " 40%,#00260d 100%)",
      noir: "radial-gradient(circle at 50% 50%,#000 0,#000 52%,#1b1b1b 70%,#050505 100%)" }[kind] || "radial-gradient(circle at 34% 28%,#fff," + col + " 55%,#000)";
    base.style.background = bg; w.appendChild(base);
    const A = (el, fr, o) => { try { el.animate(fr, Object.assign({ iterations: Infinity }, o)); } catch (e) {} };
    const part = (css) => { const e = mk("span", "position:absolute;" + css); return e; };
    if (kind !== "noir") base.appendChild(part("left:16%;top:12%;width:34%;height:22%;border-radius:50%;background:radial-gradient(ellipse,rgba(255,255,255,.85),rgba(255,255,255,0));transform:rotate(-24deg)"));   // glossy highlight
    if (kind === "jarvis") {          // arc-reactor ring + core, slowly turning
      const r = part("inset:20%;border-radius:50%;border:" + Math.max(1, px / 14) + "px dashed rgba(255,255,255,.8)"); base.appendChild(r); A(r, [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 7000 });
      const c = part("inset:38%;border-radius:50%;background:#fff;box-shadow:0 0 " + px / 4 + "px #fff"); base.appendChild(c); A(c, [{ opacity: .6 }, { opacity: 1 }, { opacity: .6 }], { duration: 2400, easing: "ease-in-out" });
    } else if (kind === "ultron") {   // one red visor-eye that scans and flickers, hairline cracks
      const sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 100 100"); sv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:.55";
      for (const d of ["M70 8 L58 30 L66 44 L52 60", "M12 62 L30 58 L38 72 L34 92", "M88 70 L72 74 L70 90"]) { const pa = document.createElementNS(NS, "path"); pa.setAttribute("d", d); pa.setAttribute("stroke", "#ff9a8f"); pa.setAttribute("stroke-width", "1.4"); pa.setAttribute("fill", "none"); sv.appendChild(pa); }
      base.appendChild(sv);
      const band = part("left:0;right:0;top:34%;height:32%;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(18,0,0,.78) 30%,rgba(18,0,0,.78) 70%,rgba(0,0,0,0))"); base.appendChild(band);
      const v = part("left:26%;right:26%;top:46.5%;height:8%;border-radius:999px;background:linear-gradient(90deg,rgba(255,40,20,0),#ff3a28 25%,#fff 50%,#ff3a28 75%,rgba(255,40,20,0));box-shadow:0 0 " + px / 6 + "px #ff2a1a,0 0 " + px / 3 + "px #ff2a1a"); base.appendChild(v);
      A(v, [{ transform: "translateX(-9%)" }, { transform: "translateX(9%)" }, { transform: "translateX(-9%)" }], { duration: 2600, easing: "ease-in-out" });
      A(v, [{ opacity: 1 }, { opacity: 1, offset: .86 }, { opacity: .25, offset: .9 }, { opacity: 1, offset: .94 }, { opacity: .5, offset: .97 }, { opacity: 1 }], { duration: 3300 });
    } else if (kind === "friday") {   // two sparkling satellites
      for (const k of [0, 1]) { const o = part("inset:-14%;"); const d = part("left:50%;top:-4%;width:" + Math.max(3, px / 7) + "px;height:" + Math.max(3, px / 7) + "px;margin-left:-" + px / 14 + "px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff,0 0 10px " + col); o.appendChild(d); w.appendChild(o);
        A(o, [{ transform: "rotate(" + k * 180 + "deg)" }, { transform: "rotate(" + (k * 180 + 360) + "deg)" }], { duration: 3600 - k * 900 }); }
      const st = part("right:20%;top:20%;width:" + px / 5 + "px;height:" + px / 5 + "px;background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)"); base.appendChild(st);
      A(st, [{ transform: "scale(.3) rotate(0)", opacity: .2 }, { transform: "scale(1.2) rotate(90deg)", opacity: 1 }, { transform: "scale(.3) rotate(180deg)", opacity: .2 }], { duration: 2200 });
    } else if (kind === "neo") {      // code falling inside the sphere
      for (let k = 0; k < 3; k++) { const c = part("left:" + (14 + k * 28) + "%;top:0;width:24%;text-align:center;font:700 " + Math.max(6, px / 4.5) + "px/1.05 monospace;color:#eafff0;text-shadow:0 0 4px #00ff66;white-space:pre"); c.textContent = "1\n0\nｱ\n1\n0\nｲ\n1\n0"; base.appendChild(c);
        A(c, [{ transform: "translateY(-70%)" }, { transform: "translateY(60%)" }], { duration: 1500 + k * 450, easing: "linear" }); }
      A(base, [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: .6, offset: .84 }, { opacity: 1, offset: .88 }], { duration: 2400, easing: "steps(1)" });
    } else if (kind === "noir") {     // a black hole: dark core, bright tilted accretion ring, slow breathing
      const mkRing = (clip, z) => { const r = part("left:-34%;right:-34%;top:36%;height:28%;border-radius:50%;border:" + Math.max(1.5, px / 11) + "px solid rgba(255,255,255,.9);box-shadow:0 0 " + px / 3 + "px rgba(255,255,255,.65),inset 0 0 " + px / 5 + "px rgba(255,190,110,.55);transform:rotate(-16deg);clip-path:" + clip + ";z-index:" + z); w.appendChild(r); A(r, [{ filter: "brightness(1)" }, { filter: "brightness(1.6)" }, { filter: "brightness(1)" }], { duration: 4200, easing: "ease-in-out" }); return r; };
      mkRing("inset(0 0 50% 0)", 0); const orbc = part("inset:0;border-radius:50%;z-index:1;box-shadow:inset 0 0 " + px / 4 + "px rgba(255,255,255,.18)"); w.appendChild(orbc); mkRing("inset(50% 0 0 0)", 2);
      A(w, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 5200, easing: "ease-in-out" });
    }
    return w;
  };
  // glass lens (SVG filter), built without innerHTML so strict sites (Trusted Types) cannot block it
  if (!document.getElementById("__jv_lg")) {
    const NS = "http://www.w3.org/2000/svg", se = (n, at) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
    const s = se("svg", { id: "__jv_lg", width: "0", height: "0", style: "position:fixed;left:0;top:0;pointer-events:none" });
    const f = se("filter", { id: "jvLens", x: "-5%", y: "-5%", width: "110%", height: "110%", "color-interpolation-filters": "sRGB" });
    f.append(se("feTurbulence", { type: "fractalNoise", baseFrequency: "0.008 0.014", numOctaves: "2", seed: "5", result: "t" }),
      se("feGaussianBlur", { in: "t", stdDeviation: "3", result: "b" }),
      se("feDisplacementMap", { in: "SourceGraphic", in2: "b", scale: "26", xChannelSelector: "R", yChannelSelector: "G" }));
    s.appendChild(f); document.documentElement.appendChild(s);
  }
  // is the page behind the top-right corner light or dark?
  const parse = x => { const m = (x || "").match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(",").map(parseFloat); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const L = q => (.2126 * q.r + .7152 * q.g + .0722 * q.b) / 255;
  let lum = null;
  const cr0 = corner || "tr", sx = cr0[1] === "l" ? 80 : innerWidth - 80, sy = cr0[0] === "b" ? innerHeight - 40 : 40;
  for (const [x, y] of [[sx, sy], [sx, cr0[0] === "b" ? sy - 70 : sy + 60], [cr0[1] === "l" ? 300 : innerWidth - 300, sy]]) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (root && root.contains(el)) continue;
      if (/^(VIDEO|CANVAS|IMG|IFRAME)$/.test(el.tagName)) { lum = .1; break; }
      const q = parse(getComputedStyle(el).backgroundColor); if (q && q.a > .15) { lum = L(q); break; }
    }
    if (lum !== null) break;
  }
  if (lum === null) { const q = parse(getComputedStyle(document.documentElement).backgroundColor); lum = q && q.a > .15 ? L(q) : 1; }
  const dark = lum < .5;
  const lens = !!(window.CSS && CSS.supports && CSS.supports("backdrop-filter", "url(#jvLens) blur(2px)"));
  const bf = lens ? "blur(3px) url(#jvLens) saturate(1.7) brightness(1.08)" : "blur(20px) saturate(180%)";
  const glass = (extra) => "backdrop-filter:" + bf + ";-webkit-backdrop-filter:" + bf + ";" +
    (dark ? "background:linear-gradient(135deg,rgba(255,255,255,.22),rgba(255,255,255,.06) 60%,rgba(255,255,255,.12));border:1px solid rgba(255,255,255,.32);color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.45);"
          : "background:linear-gradient(135deg,rgba(255,255,255,.72),rgba(255,255,255,.30) 60%,rgba(255,255,255,.52));border:1px solid rgba(255,255,255,.8);color:#0b1220;text-shadow:0 1px 2px rgba(255,255,255,.5);") +
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(255,255,255,.14),inset 0 0 18px rgba(255,255,255,.08),0 10px 30px rgba(0,0,0," + (dark ? ".38" : ".16") + ");" +
    "font-family:" + ST.f + ";" + (ST.it ? "font-style:italic;" : "") + (extra || "");
  const send = m => { try { chrome.runtime.sendMessage(m, resp => { void chrome.runtime.lastError; if (resp && resp.error) showReply(resp.error); }); } catch (e) { showReply("Reload this page once so the updated Jarvis extension can connect."); } root._la = Date.now(); };
  function showReply(t) {
    const r = root.querySelector(".r"); r.textContent = ""; const sp = document.createElement("span"); sp.textContent = t; r.appendChild(sp);
    if (t && t.length > 24 && !/^(Looking|Reading|Sending|Watching|Jarvis didn)/.test(t)) {   // keep a good answer in core memory with one click
      const b = document.createElement("div"); b.textContent = "Save to memory"; b.style.cssText = "margin-top:8px;font-size:12px;font-weight:700;opacity:.75;cursor:pointer;text-decoration:underline";
      b.onclick = e => { e.stopPropagation(); send({ t: "remember", text: t.slice(0, 400) }); b.textContent = "Saved to core memory"; b.style.pointerEvents = "none"; };
      r.appendChild(b);
    }
    r.style.display = "block"; clearTimeout(r._t); const ms = ((root._stay === 0 ? 0 : (root._stay || 25))) * 1000;
    if (ms > 0) r._t = setTimeout(() => { r.style.display = "none"; }, ms);
  }

  if (!root) {
    root = mk("div", "position:fixed;top:12px;right:12px;z-index:2147483647;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:min(380px,82vw);font-size:13px");
    root.id = ID; root._la = Date.now();
    const tell = m => { try { chrome.runtime.sendMessage(m, () => void chrome.runtime.lastError); } catch (e) {} };
    const panel = on => { if (on) root.dataset.panel = "1"; else delete root.dataset.panel; tell({ t: "panel", open: !!on }); };
    const full = mk("div", "display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:100%"); full.className = "full";
    const top = mk("div", "display:flex;gap:6px;align-items:center"); top.className = "top";
    const p = mk("div"); p.className = "p";
    for (const c of ["i", "n", "l"]) { const e = mk(c === "n" ? "b" : "span"); e.className = c; p.appendChild(e); }
    const lv = mk("span", "display:none;gap:2px;align-items:flex-end;height:14px"); lv.className = "lv";
    for (let k = 0; k < 5; k++) lv.appendChild(mk("i", "display:block;width:3px;border-radius:2px;height:" + (4 + k * 2) + "px;background:currentColor;opacity:.25"));
    p.appendChild(lv);
    const mn = mk("div", "pointer-events:auto;cursor:pointer;width:22px;height:22px;display:flex;align-items:center;justify-content:center;border-radius:50%;font:700 13px system-ui", "›"); mn.className = "mn"; mn.title = "Minimise";
    top.append(p, mn);
    const tm = mk("div", "display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end"); tm.className = "tm";
    const c = mk("div"); c.className = "c";
    const r = mk("div"); r.className = "r"; r.title = "Click to dismiss"; r.onclick = () => { r.style.display = "none"; };
    const acts = mk("div", "display:flex;gap:6px;pointer-events:auto"); acts.className = "acts";
    const mkBtn = (t, tip, f) => { const b = mk("div", "pointer-events:auto;cursor:pointer;padding:5px 11px;border-radius:999px;font:600 12px system-ui;white-space:nowrap", t); b.className = "pa"; b.title = tip; b.onclick = f; acts.appendChild(b); return b; };
    const pn = mk("div"); pn.className = "pn";
    const ask = mk("div", "display:none;gap:6px;pointer-events:auto"); ask.className = "ask";
    const inp = mk("input", "pointer-events:auto;width:230px;padding:7px 12px;border-radius:999px;outline:none;font:13px system-ui;background:transparent"); inp.placeholder = "Type to Jarvis…"; inp.autocomplete = "off";
    const go = mk("div", "pointer-events:auto;cursor:pointer;padding:6px 12px;border-radius:999px;font:700 12px system-ui", "Send"); go.className = "go";
    ask.append(inp, go);
    const doAsk = () => { const t = inp.value.trim(); if (!t) return; inp.value = ""; showReply("…"); send({ t: "ask", text: t }); };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") doAsk(); else if (e.key === "Escape") { ask.style.display = "none"; inp.blur(); panel(false); } };
    inp.onkeyup = e => e.stopPropagation(); inp.onkeypress = e => e.stopPropagation();
    go.onclick = doAsk;
    mkBtn("👁 Summarise", "See my screen or video and summarise it", () => { showReply("Looking at it…"); send({ t: "summarise" }); });
    mkBtn("📑 Tabs", "Pick an open tab or app to summarise", () => {
      if (pn.style.display === "block") { pn.style.display = "none"; panel(false); return; }
      pn.textContent = "…"; pn.style.display = "block"; panel(true);
      try { chrome.runtime.sendMessage({ t: "overview" }, resp => {
        void chrome.runtime.lastError; pn.textContent = "";
        if (!resp) { pn.textContent = "Jarvis isn't reachable."; return; }
        const head = t => pn.appendChild(mk("div", "font:700 11px system-ui;opacity:.7;margin:4px 6px 2px;text-transform:uppercase;letter-spacing:.06em", t));
        const row = (t, f) => { const e = mk("div", "pointer-events:auto;cursor:pointer;padding:6px 10px;border-radius:10px;font:13px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:330px", t); e.onmouseenter = () => { e.style.background = "rgba(128,128,128,.28)"; }; e.onmouseleave = () => { e.style.background = ""; }; e.onclick = f; pn.appendChild(e); };
        head("Open tabs"); (resp.tabs || []).slice(0, 14).forEach(t => row((t.active ? "● " : "") + (t.title || t.url), () => { pn.style.display = "none"; panel(false); showReply("Reading that tab…"); send({ t: "tab", title: t.title, url: t.url }); }));
        if ((resp.apps || []).length) { head("Apps"); resp.apps.slice(0, 12).forEach(a => row(a.name + (a.title ? " — " + a.title : ""), () => { pn.style.display = "none"; panel(false); showReply("Looking at " + a.name + "…"); send({ t: "app", name: a.name }); })); }
      }); } catch (e) { pn.textContent = "Reload this page once so the updated extension can connect."; }
    });
    mkBtn("⌨ Ask", "Type a message to Jarvis from here", () => { const open = ask.style.display === "flex"; ask.style.display = open ? "none" : "flex"; if (open) panel(false); else { panel(true); inp.focus(); } });
    full.append(top, tm, c, r, acts, pn, ask);
    const arrow = mk("div", "display:none;pointer-events:auto;cursor:pointer;width:30px;height:30px;align-items:center;justify-content:center;border-radius:50%;font:700 15px system-ui", "‹"); arrow.className = "arrow"; arrow.title = "Open Jarvis badge";
    root.append(full, arrow);
    root._apply = () => { const m = root.dataset.min === "1"; full.style.display = m ? "none" : "flex"; arrow.style.display = m ? "flex" : "none"; };
    mn.onclick = () => { root.dataset.min = "1"; root._apply(); tell({ t: "min", v: true }); };
    arrow.onclick = () => { root.dataset.min = "0"; root._la = Date.now(); root._apply(); tell({ t: "min", v: false }); };
    root._ti = setInterval(() => root._tick && root._tick(), 500);
    document.documentElement.appendChild(root);
  }
  const $ = s => root.querySelector(s);
  const prev = root.dataset.st || ""; root.dataset.st = state;
  clearInterval(root._mt); root.dataset.min = +min ? "1" : "0";   // the extension decides, so every tab agrees
  // corner of the screen
  { const isB = cr0[0] === "b", isL = cr0[1] === "l", al = isL ? "flex-start" : "flex-end", fl = root.querySelector(".full");
    root.style.top = isB ? "auto" : "12px"; root.style.bottom = isB ? "12px" : "auto"; root.style.left = isL ? "12px" : "auto"; root.style.right = isL ? "auto" : "12px";
    root.style.alignItems = al; root.style.flexDirection = isB ? "column-reverse" : "column"; fl.style.alignItems = al; fl.style.flexDirection = isB ? "column-reverse" : "column"; root.querySelector(".tm").style.justifyContent = al; }
  // badge pill
  const p = $(".p"); p.style.cssText = "display:flex;gap:8px;align-items:center;white-space:nowrap;padding:6px 14px;border-radius:" + ST.r + ";border:1px solid " + color + ";" +
    "background:rgba(8,12,20,.55);backdrop-filter:blur(10px) saturate(150%);-webkit-backdrop-filter:blur(10px) saturate(150%);color:#fff;font:600 13px " + ST.f + ";" + (ST.up ? "text-transform:uppercase;letter-spacing:.06em;" : "") + (ST.it ? "font-style:italic;" : "") +
    "box-shadow:0 0 14px " + (/^#[0-9a-f]{6}$/i.test(color) ? color + "88" : "rgba(0,0,0,.5)") + ";opacity:" + (state === "wake" ? ".8" : "1") + ";transition:opacity .3s";
  const i = $(".i"); { const sk = core + color; if (i.dataset.sk !== sk) { i.dataset.sk = sk; i.textContent = ""; i.style.cssText = "display:inline-flex;align-items:center"; i.appendChild(sph(core, color, 20)); } }
  $(".n").textContent = name || ""; $(".l").textContent = text ? "· " + text : "";
  const lv = $(".lv"), lvl = Math.max(0, Math.min(5, +level || 0)); lv.style.display = state === "listening" ? "flex" : "none"; lv.style.color = color;
  [...lv.children].forEach((b, k) => { b.style.opacity = k < lvl ? "1" : ".25"; });
  if (p._a) { p._a.cancel(); p._a = null; }
  if (state === "listening" || state === "speaking") p._a = p.animate([{ transform: "scale(1)" }, { transform: "scale(" + (state === "listening" ? 1.05 : 1.03) + ")" }, { transform: "scale(1)" }], { duration: state === "listening" ? 1100 : 700, iterations: Infinity });
  $(".mn").style.cssText += ";" + glass("color:inherit");
  // prompt caption (liquid glass, under the badge)
  const c = $(".c"); c.style.cssText = "font-weight:600;font-size:15px;line-height:1.4;text-align:left;max-width:360px;padding:9px 16px;border-radius:20px;word-break:break-word;" + glass();
  c.textContent = caption ? "“" + caption + "”" : ""; c.style.display = caption ? "block" : "none";
  // reply from Jarvis (summaries, answers to what you typed here)
  const r = $(".r"); r.style.cssText = "pointer-events:auto;cursor:pointer;max-width:360px;max-height:260px;overflow:auto;padding:10px 16px;border-radius:20px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word;display:" + (r.style.display || "none") + ";" + glass();
  root._stay = rstay;
  if (reply && rid && root._rid !== rid) { root._rid = rid; showReply(reply); }
  // the minimised thing: a small arrow, or the core itself
  { const ar = root.querySelector(".arrow");
    if (miniStyle === "core") {
      ar.style.cssText = "pointer-events:auto;cursor:pointer;width:46px;height:46px;align-items:center;justify-content:center;background:none;border:0;padding:0;position:relative;transition:transform .3s";
      ar.title = "Open Jarvis badge"; const sk = core + color + "m";
      if (ar.dataset.sk !== sk) { ar.dataset.sk = sk; ar.textContent = ""; ar.appendChild(sph(core, color, 42)); }
      if (ar._pl !== state) { if (ar._pa) ar._pa.cancel(); ar._pl = state; ar._pa = ar.animate([{ transform: "scale(1)" }, { transform: "scale(" + (state === "wake" ? 1.06 : 1.14) + ")" }, { transform: "scale(1)" }], { duration: state === "wake" ? 2800 : 900, iterations: Infinity, easing: "ease-in-out" }); }
    } else {
      if (ar._pa) { ar._pa.cancel(); ar._pa = null; ar._pl = null; }
      ar.style.cssText = "pointer-events:auto;cursor:pointer;width:30px;height:30px;align-items:center;justify-content:center;border-radius:50%;font:700 15px system-ui;position:relative;" + glass("color:inherit"); ar.dataset.sk = ""; ar.textContent = "‹"; ar.title = "Open Jarvis badge";
    }
  }
  // a core was switched (or breached): the badge / minimised core flashes and morphs
  if (swap && root._swap !== swap) {
    const first = root._swap === undefined; root._swap = swap; const ts = +String(swap).split(":")[0], kind = String(swap).split(":")[1];
    if (!first && Date.now() - ts < 8000) {
      const tg = root.dataset.min === "1" ? root.querySelector(".arrow") : root.querySelector(".p");
      const ring = mk("span", "position:absolute;inset:-2px;border-radius:inherit;border:2px solid " + color + ";pointer-events:none"); tg.style.position = "relative"; tg.appendChild(ring);
      ring.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(2.8)", opacity: 0 }], { duration: 900, easing: "ease-out" }).onfinish = () => ring.remove();
      if (kind === "breach") tg.animate([{ transform: "translate(0,0) scale(1)", filter: "hue-rotate(0deg) brightness(1)" }, { transform: "translate(-7px,2px) scale(1.3)", filter: "hue-rotate(110deg) brightness(2.2)" }, { transform: "translate(6px,-3px) scale(.8)", filter: "hue-rotate(220deg) brightness(1.6)" },
        { transform: "translate(-4px,1px) scale(1.2)", filter: "hue-rotate(300deg) brightness(2)" }, { transform: "translate(3px,2px) scale(.95)", filter: "hue-rotate(60deg)" }, { transform: "translate(0,0) scale(1)", filter: "none" }], { duration: 1300, easing: "steps(10)" });
      else tg.animate([{ transform: "scale(1)", filter: "brightness(1)" }, { transform: "scale(1.25)", filter: "brightness(1.8)" }, { transform: "scale(1)", filter: "brightness(1)" }], { duration: 700, easing: "ease-in-out" });
    }
  }
  // buttons and panels
  for (const b of root.querySelectorAll(".pa")) b.style.cssText += ";" + glass("color:inherit");
  root.querySelector(".pn").style.cssText = "display:" + (root.querySelector(".pn").style.display || "none") + ";max-height:260px;overflow:auto;max-width:340px;padding:6px;border-radius:18px;" + glass();
  const ak = root.querySelector(".ask"); ak.querySelector("input").style.cssText += ";" + glass("color:inherit"); ak.querySelector(".go").style.cssText += ";" + glass("color:inherit");
  // timers
  try { root._timers = JSON.parse(timersJson || "[]"); } catch (e) { root._timers = []; }
  root._tick = () => {
    const tm = root.querySelector(".tm"), now = Date.now(); let list = root._timers || [];
    const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(q).padStart(2, "0"); };
    while (tm.children.length > list.length) tm.lastChild.remove();
    list.forEach((t, k) => {
      let e = tm.children[k]; if (!e) { e = mk("div"); tm.appendChild(e); }
      const left = t.d ? t.d - now : t.s, done = t.d && left <= 0;
      e.style.cssText = "padding:5px 12px;border-radius:999px;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;" + glass(done ? "outline:2px solid " + color + ";" : "");
      e.textContent = (done ? "⏰ Time's up" : (t.d ? "⏱ " : "⏸ ") + fmt(left)) + (t.l ? " · " + t.l : "");
    });
    tm.style.display = list.length ? "flex" : "none";
  };
  root._tick();
  root._apply();
}
const okTab = t => t && /^https?:/.test(t.url || "") && !isJarvis(t);
async function applyOne(tabId) {
  if (badgeArgs[0] === "off") return;
  try { const t = await chrome.tabs.get(tabId); if (okTab(t)) await chrome.scripting.executeScript({ target: { tabId }, func: badgeFn, args: curArgs() }); } catch (e) {}
}
async function applyBadge() {
  const tabs = (await chrome.tabs.query(badgeArgs[0] === "off" ? {} : { active: true })).filter(okTab);
  for (const t of tabs) { try { await chrome.scripting.executeScript({ target: { tabId: t.id }, func: badgeFn, args: curArgs() }); } catch (e) {} }
}
chrome.tabs.onActivated.addListener(({ tabId }) => applyOne(tabId));
chrome.tabs.onUpdated.addListener((id, info) => { if (info.status === "complete") applyOne(id); });

// Runs INSIDE YouTube / Instagram / Facebook pages: skips ads (real mouse-event click on Skip, plus jumping the ad to its end), hops past sponsored posts.
function adSkipCtl(on) {
  if (window.__jvAdSkip) { clearInterval(window.__jvAdSkip); window.__jvAdSkip = null; }
  if (!on) return "off";
  const host = location.hostname; let saved = null, lastHop = 0, lastToast = 0;
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const fire = el => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0 };
    for (const t of ["pointerover", "pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
      try { el.dispatchEvent(t.startsWith("pointer") && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerType: "mouse", isPrimary: true }, o)) : new MouseEvent(t, o)); } catch (e) {}
    }
    try { el.click(); } catch (e) {}
  };
  const clickAny = sels => { for (const s of sels) for (const b of document.querySelectorAll(s)) if (vis(b)) { fire(b); return true; } return false; };
  const toast = () => {
    if (Date.now() - lastToast < 4000) return; lastToast = Date.now();
    const t = document.createElement("div"); t.textContent = "⏭ Ad skipped";
    t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483647;padding:7px 16px;border-radius:999px;font:600 13px system-ui;color:#fff;background:rgba(20,20,24,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.3);pointer-events:none;transition:opacity .5s";
    document.documentElement.appendChild(t); setTimeout(() => { t.style.opacity = "0"; }, 1400); setTimeout(() => t.remove(), 2000);
  };
  const scroller = el => { while (el && el !== document.body && el !== document.documentElement) { const st = getComputedStyle(el); if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 10) return el; el = el.parentElement; } return document.scrollingElement; };
  window.__jvAdSkip = setInterval(() => {
    try {
      if (host.includes("youtube.com")) {
        const p = document.querySelector("#movie_player"), v = document.querySelector("#movie_player video.html5-main-video") || document.querySelector("#movie_player video") || document.querySelector("video");
        const ad = !!(p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting")));
        if (ad && v) {
          // YouTube ignores plain script clicks on Skip sometimes, so do both: click it AND jump the ad to its last moment
          const clicked = clickAny([".ytp-skip-ad-button", ".ytp-ad-skip-button", ".ytp-ad-skip-button-modern", ".ytp-ad-skip-button-container button", "button[class*='skip-button']", ".videoAdUiSkipButton"]);
          if (!saved) saved = { m: v.muted, r: v.playbackRate };
          v.muted = true; try { v.playbackRate = 16; } catch (e) {}
          if (isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - .2) { try { v.currentTime = v.duration - .05; } catch (e) {} }
          if (clicked || (isFinite(v.duration) && v.duration > 0)) toast();
        } else if (saved && v) { v.muted = saved.m; try { v.playbackRate = saved.r; } catch (e) {} saved = null; }
        clickAny([".ytp-ad-overlay-close-button"]);
      } else if (/instagram|facebook/.test(host) && Date.now() - lastHop > 1500) {
        for (const t of document.querySelectorAll("span,div")) {
          if (t.children.length || !/^sponsored$/i.test((t.textContent || "").trim())) continue;
          const r = t.getBoundingClientRect();
          if (r.height > 0 && r.top > -40 && r.top < innerHeight * .55) { lastHop = Date.now(); scroller(t).scrollBy({ top: innerHeight * .9, behavior: "smooth" }); toast(); break; }
        }
      }
    } catch (e) {}
  }, 250);
  return "on";
}
const AD_SITES = /^https?:\/\/([^/]*\.)?(youtube\.com|instagram\.com|facebook\.com)/;
async function setAdSkip(on) {
  await chrome.storage.local.set({ adskip: on });
  let n = 0;
  for (const t of (await chrome.tabs.query({})).filter(t => AD_SITES.test(t.url || ""))) { try { await chrome.scripting.executeScript({ target: { tabId: t.id }, func: adSkipCtl, args: [on] }); n++; } catch (e) {} }
  return { tabs: n };
}
chrome.tabs.onUpdated.addListener(async (id, info, tab) => {
  if (info.status !== "complete" || !AD_SITES.test(tab.url || "")) return;
  const { adskip } = await chrome.storage.local.get("adskip");
  if (adskip) { try { await chrome.scripting.executeScript({ target: { tabId: id }, func: adSkipCtl, args: [true] }); } catch (e) {} }
});

// self-healing + fast updates: ask Jarvis for the current badge, and put it back if a page lost it
let fastUntil = 0;
async function jarvisOpen() { try { return (await chrome.tabs.query({ url: ["http://localhost:8000/*", "http://127.0.0.1:8000/*"] })).length > 0; } catch (e) { return true; } }
async function pullBadge() {
  try {
    const j = await (await fetch(BASE + "/badge")).json();
    const a = [j.state || "off", j.text || "", j.color || "", j.caption || "", j.core || "", j.name || "", j.timers || "[]", j.level || 0, j.reply || "", j.rid || "", 0, j.mini || "core", j.swap || "", j.corner || "tr", j.rstay === 0 ? 0 : (j.rstay || 25)];
    const ch = JSON.stringify(a) !== JSON.stringify(badgeArgs); if (ch) setArgs(a); return ch;
  } catch (e) { return false; }
}
async function healBadge() {
  if (!(await jarvisOpen())) { if (badgeArgs[0] !== "off") { badgeArgs = ["off"]; await applyBadge(); } return; }   // Jarvis was closed: badges go away
  if (await pullBadge()) { await applyBadge(); return; }
  if (!badgeMin && badgeArgs[0] === "wake" && !panelOpen && Date.now() - lastActive > 25000) { badgeMin = true; await applyBadge(); return; }   // idle: shrink (in every tab)
  if (badgeArgs[0] === "off") return;
  const t = (await chrome.tabs.query({ active: true, lastFocusedWindow: true })).filter(okTab)[0]; if (!t) return;
  try { const [r] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => !!document.getElementById("__jv_badge2") }); if (!r || !r.result) await applyOne(t.id); } catch (e) {}
}
(async function tick() { try { await healBadge(); } catch (e) {} setTimeout(tick, Date.now() < fastUntil ? 600 : 2000); })();
// buttons on the badge talk to Jarvis through here
chrome.runtime.onMessage.addListener((m, sender, send) => {
  (async () => {
    try {
      if (m.t === "overview") {
        const tabs = (await chrome.tabs.query({})).filter(t => /^https?:/.test(t.url || "") && !isJarvis(t)).map(t => ({ title: t.title || t.url, url: t.url, active: t.active }));
        let apps = []; try { apps = (await (await fetch(BASE + "/overview")).json()).apps || []; } catch (e) {}
        send({ tabs, apps }); return;
      }
      if (m.t === "min") { badgeMin = !!m.v; lastActive = Date.now(); await applyBadge(); send({ ok: true }); return; }
      if (m.t === "panel") { panelOpen = !!m.open; lastActive = Date.now(); send({ ok: true }); return; }
      if (["summarise", "ask", "tab", "app", "remember"].includes(m.t)) {
        lastActive = Date.now(); badgeMin = false;
        fastUntil = Date.now() + 120000;
        const r = await fetch(BASE + "/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...m, kind: m.t }) });
        send(r.ok ? { ok: true } : { error: "Jarvis didn't accept that." }); return;
      }
      send({ error: "unknown request" });
    } catch (e) { send({ error: "Jarvis isn't running. Start it with ui." }); }
  })();
  return true;
});

// tell Jarvis whether any other tab is playing sound
setInterval(async () => {
  try {
    const t = (await chrome.tabs.query({ audible: true })).filter(x => !isJarvis(x));
    await fetch(BASE + "/ext/state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audible: t.map(x => x.title) }) });
  } catch (e) {}
}, 3000);

async function loop() {
  for (;;) {
    try {
      const cmd = await (await fetch(BASE + "/ext/poll")).json();
      if (cmd && cmd.id) {
        let result;
        try { result = await handle(cmd); } catch (e) { result = { error: String(e) }; }
        await fetch(BASE + "/ext/result", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: cmd.id, result }) });
      }
    } catch (e) { await new Promise(r => setTimeout(r, 3000)); }
  }
}
loop();
chrome.alarms.create("keepalive", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(() => {});
