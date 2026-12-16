# Jarvis UI for OpenJarvis
# Copyright (c) 2026 MASVAG. Free for noncommercial use.
# Credits: Mathews, Saarang, Vighnesh
# Licensed under the PolyForm Noncommercial License 1.0.0. Keep this notice
# and the credits. Do not claim this as your own work. See LICENSE.
"""Game mode for Jarvis: tune Windows for gaming, then start the game you pick (one client only).

Everything here is reversible ("game mode off") and conservative: it only closes apps from a list you can edit,
never touches system processes or your browser, and tells you exactly what it did.
"""
import json, os, re, subprocess, sys, threading, time
from pathlib import Path

HERE = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).parent
CFG_FILE, STATE_FILE = HERE / "gamemode.json", HERE / "gamemode_state.json"
IS_WIN = sys.platform.startswith("win")

# never closed, whatever is in the list (your browser holds the Jarvis page)
NEVER_CLOSE = {"system", "explorer", "svchost", "csrss", "winlogon", "dwm", "services", "lsass", "wininit", "smss", "brave", "python", "pythonw",
               "powershell", "pwsh", "cmd", "conhost", "taskmgr", "msmpeng", "searchhost", "startmenuexperiencehost", "runtimebroker", "ctfmon",
               "fontdrvhost", "audiodg", "sihost", "shellexperiencehost", "textinputhost", "securityhealthservice"}
DEFAULT_CFG = {"close": ["OneDrive", "Teams", "ms-teams", "Skype", "Zoom", "Dropbox", "Slack", "AdobeCollabSync", "CCXProcess", "YourPhone", "PhoneExperienceHost", "Widgets"],
               "custom": [], "boost": True, "toasts": True, "focus": True}
HIGH, ULTIMATE = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c", "e9a42b02-d5df-448d-aa00-03f14749eb61"
ROBLOX_PROCS = ["RobloxPlayerBeta", "RobloxPlayerLauncher", "Roblox"]
PRESETS = {
    "minecraft": {"title": "Minecraft", "aliases": ["minecraft", "mine craft", "minecraft java", "minecraft bedrock", "mc"],
                  "procs": ["MinecraftLauncher", "Minecraft.Windows", "javaw", "Minecraft"], "boost": ["javaw", "Minecraft.Windows"],
                  "launch": [{"app": "Minecraft Launcher"}, {"uri": "minecraft://"}]},
    "bloxfruits": {"title": "Blox Fruits (Roblox)", "aliases": ["blox fruits", "blox fruit", "bloxfruits", "bloxfruit", "block fruits", "blocks fruits", "blox"],
                   "procs": ROBLOX_PROCS, "boost": ["RobloxPlayerBeta"],
                   "launch": [{"uri": "roblox://placeId=2753915549"}, {"url": "https://www.roblox.com/games/2753915549/Blox-Fruits"}]},
    "roblox": {"title": "Roblox", "aliases": ["roblox", "robux"], "procs": ROBLOX_PROCS, "boost": ["RobloxPlayerBeta"],
               "launch": [{"app": "Roblox Player"}, {"uri": "roblox-player:"}, {"url": "https://www.roblox.com/home"}]},
    "fortnite": {"title": "Fortnite", "aliases": ["fortnite"], "procs": ["FortniteClient-Win64-Shipping", "EpicGamesLauncher"], "boost": ["FortniteClient-Win64-Shipping"],
                 "launch": [{"uri": "com.epicgames.launcher://apps/Fortnite?action=launch&silent=true"}]},
    "cs2": {"title": "Counter-Strike 2", "aliases": ["cs2", "counter strike", "counter-strike", "csgo", "cs go"], "procs": ["cs2"], "boost": ["cs2"],
            "launch": [{"uri": "steam://rungameid/730"}]},
    "steam": {"title": "Steam", "aliases": ["steam"], "procs": ["steam"], "boost": [], "launch": [{"uri": "steam://open/main"}, {"app": "Steam"}]},
}
SAFE = re.compile(r"^[\w .\-()+]{1,60}$")


# ---------- small wrappers (the tests replace these) ----------
def _run(args, timeout=12):
    if not IS_WIN:
        return 1, ""
    try:
        r = subprocess.run(args, capture_output=True, text=True, timeout=timeout, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        return r.returncode, (r.stdout or "") + (r.stderr or "")
    except Exception as e:
        return 1, str(e)


def _ps(script, timeout=15):
    return _run(["powershell", "-NoProfile", "-NonInteractive", "-Command", script], timeout)


def _tasklist():
    rc, out = _run(["tasklist", "/FO", "CSV", "/NH"])
    names = set()
    for line in out.splitlines():
        m = re.match(r'^"([^"]+)"', line.strip())
        if m:
            names.add(re.sub(r"\.exe$", "", m.group(1), flags=re.I).lower())
    return names


def _open_uri(uri):
    if not IS_WIN:
        raise OSError("not windows")
    os.startfile(uri)  # noqa


def _sleep(s):
    time.sleep(s)


# ---------- config and state ----------
def load_cfg():
    try:
        c = json.loads(CFG_FILE.read_text(encoding="utf-8"))
    except Exception:
        c = {}
    out = dict(DEFAULT_CFG); out.update({k: v for k, v in c.items() if k in DEFAULT_CFG})
    return out


def save_cfg(d):
    c = load_cfg()
    if isinstance(d.get("close"), list):
        c["close"] = [x.strip() for x in d["close"] if isinstance(x, str) and SAFE.match(x.strip())][:40]
    if isinstance(d.get("custom"), list):
        cl = []
        for g in d["custom"][:30]:
            try:
                t, l = str(g["title"]).strip()[:40], str(g["launch"]).strip()[:400]
                if t and l:
                    cl.append({"title": t, "launch": l, "proc": str(g.get("proc", "")).strip()[:60], "aliases": [a.strip().lower() for a in g.get("aliases", [t]) if isinstance(a, str) and a.strip()][:6] or [t.lower()]})
            except Exception:
                pass
        c["custom"] = cl
    for k in ("boost", "toasts", "focus"):
        if k in d:
            c[k] = bool(d[k])
    CFG_FILE.write_text(json.dumps(c, indent=1), encoding="utf-8")
    return c


def _state():
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_state(s):
    try:
        STATE_FILE.write_text(json.dumps(s), encoding="utf-8")
    except Exception:
        pass


# ---------- games ----------
def all_games():
    g = {k: dict(v, id=k, custom=False) for k, v in PRESETS.items()}
    for i, c in enumerate(load_cfg()["custom"]):
        proc = re.sub(r"\.exe$", "", c.get("proc", ""), flags=re.I)
        g["c%d" % i] = {"id": "c%d" % i, "title": c["title"], "aliases": c["aliases"], "procs": [proc] if proc else [], "boost": [proc] if proc else [],
                        "launch": [{"raw": c["launch"]}], "custom": True}
    return g


def find_game(text):
    t = " " + re.sub(r"[^a-z0-9 ]+", " ", (text or "").lower()).strip() + " "
    best, blen = None, 0
    for g in all_games().values():
        for a in g["aliases"] + [g["title"].lower()]:
            a2 = " " + re.sub(r"[^a-z0-9 ]+", " ", a.lower()).strip() + " "
            if a2 in t and len(a2) > blen:
                best, blen = g, len(a2)
    return best


def snapshot():
    running = _tasklist()
    games = [{"id": g["id"], "title": g["title"], "aliases": g["aliases"], "custom": g["custom"],
              "running": any(p.lower() in running for p in g["procs"])} for g in all_games().values()]
    cfg = load_cfg()
    return {"games": games, "cfg": cfg, "active": bool(_state().get("active")), "win": IS_WIN}


# ---------- optimise / restore ----------
def _free_mb():
    rc, out = _ps("(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory")
    m = re.search(r"\d+", out or "")
    return int(m.group()) // 1024 if m else None


def optimise():
    """Returns the list of things it did, in plain words."""
    cfg, st, lines = load_cfg(), _state(), []
    if not IS_WIN:
        return ["(Not Windows: nothing was changed.)"]
    before = _free_mb()
    # 1. high-performance power plan
    rc, out = _run(["powercfg", "/getactivescheme"])
    m = re.search(r"([0-9a-f]{8}-[0-9a-f-]{27})", out or "", re.I)
    cur = m.group(1).lower() if m else None
    if cur and cur not in (HIGH, ULTIMATE):
        st.setdefault("power", cur)
        ok = _run(["powercfg", "/setactive", HIGH])[0] == 0
        if not ok:
            rc2, o2 = _run(["powercfg", "/duplicatescheme", HIGH]); m2 = re.search(r"([0-9a-f]{8}-[0-9a-f-]{27})", o2 or "", re.I)
            ok = bool(m2) and _run(["powercfg", "/setactive", m2.group(1)])[0] == 0
        lines.append("Power plan set to High performance." if ok else "Couldn't switch the power plan (your PC may not allow it).")
    elif cur:
        lines.append("Power plan was already on high performance.")
    # 2. Windows Game Mode
    ok = _run(["reg", "add", r"HKCU\Software\Microsoft\GameBar", "/v", "AutoGameModeEnabled", "/t", "REG_DWORD", "/d", "1", "/f"])[0] == 0
    lines.append("Windows Game Mode is on." if ok else "Couldn't turn Windows Game Mode on.")
    # 3. notifications off
    if cfg["toasts"]:
        key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\PushNotifications"
        rc, out = _run(["reg", "query", key, "/v", "ToastEnabled"]); m = re.search(r"0x([0-9a-f]+)", out or "", re.I)
        st.setdefault("toast", int(m.group(1), 16) if m else 1)
        ok = _run(["reg", "add", key, "/v", "ToastEnabled", "/t", "REG_DWORD", "/d", "0", "/f"])[0] == 0
        lines.append("Notification pop-ups are off." if ok else "Couldn't switch notifications off.")
    # 4. close background apps from your list
    running, closed = _tasklist(), []
    for name in cfg["close"]:
        n = re.sub(r"\.exe$", "", name, flags=re.I)
        if n.lower() in NEVER_CLOSE or n.lower() not in running or not SAFE.match(n):
            continue
        if _run(["taskkill", "/IM", n + ".exe"])[0] == 0:
            closed.append(n)
    st["closed"] = (st.get("closed", []) + closed)[-40:]
    lines.append("Closed: " + ", ".join(closed) + "." if closed else "No background apps from your list were running.")
    _sleep(1.2)
    after = _free_mb()
    if before and after:
        lines.append("Free memory: %d MB (was %d MB)." % (after, before))
    st["active"], st["t"] = True, time.time()
    _save_state(st)
    return lines


def restore():
    st, lines = _state(), []
    if not IS_WIN:
        return ["(Not Windows: nothing to restore.)"]
    if st.get("power"):
        lines.append("Power plan restored." if _run(["powercfg", "/setactive", st["power"]])[0] == 0 else "Couldn't restore the power plan.")
    if "toast" in st:
        _run(["reg", "add", r"HKCU\Software\Microsoft\Windows\CurrentVersion\PushNotifications", "/v", "ToastEnabled", "/t", "REG_DWORD", "/d", str(st["toast"]), "/f"])
        lines.append("Notification pop-ups are back on.")
    if st.get("closed"):
        lines.append("Apps that were closed (open them yourself if you need them): " + ", ".join(sorted(set(st["closed"]))) + ".")
    _save_state({"active": False})
    return lines or ["Game mode is off."]


# ---------- launching ----------
def _start_app(name):
    if not SAFE.match(name):
        return False
    rc, out = _ps("$a = Get-StartApps | Where-Object { $_.Name -like '*%s*' } | Select-Object -First 1; if ($a) { Start-Process ('shell:AppsFolder\\' + $a.AppID); 'ok' } else { 'none' }" % name.replace("'", ""))
    return "ok" in (out or "")


def _boost_later(names):
    names = [re.sub(r"\.exe$", "", n, flags=re.I) for n in names if n and SAFE.match(n)]
    if not names:
        return

    def work():
        for _ in range(24):
            _sleep(5)
            run = _tasklist()
            hit = [n for n in names if n.lower() in run]
            if hit:
                for n in hit:
                    _ps("Get-Process -Name '%s' -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'High' } catch {} }" % n)
                return
    threading.Thread(target=work, daemon=True).start()


def launch(game_id):
    g = all_games().get(game_id)
    if not g:
        return "I don't know that game."
    running = _tasklist()
    if any(p.lower() in running for p in g["procs"]):
        return g["title"] + " is already running, so I didn't start another copy."
    errs = []
    for step in g["launch"]:
        try:
            if "uri" in step:
                _open_uri(step["uri"])
            elif "url" in step:
                _open_uri(step["url"])
            elif "app" in step:
                if not _start_app(step["app"]):
                    raise OSError("app not found")
            elif "raw" in step:
                raw = step["raw"]
                if re.match(r"^[a-z][\w+.-]*://", raw, re.I) or raw.lower().startswith(("steam:", "roblox")):
                    _open_uri(raw)
                elif os.path.isfile(raw):
                    subprocess.Popen([raw], cwd=os.path.dirname(raw) or None)
                else:
                    raise OSError("file not found: " + raw)
            if load_cfg()["boost"]:
                _boost_later(g.get("boost") or [])
            return "Starting " + g["title"] + (" (one client)." if g["procs"] else ".")
        except Exception as e:
            errs.append(str(e))
    return "I couldn't start " + g["title"] + (" (" + errs[-1] + "). Check it is installed, or fix its launch command in Settings, Gaming." if errs else ".")


def handle(action, game=None, do_launch=True):
    """The server calls this. Returns {lines: [...], active: bool}."""
    if action == "off":
        return {"lines": restore(), "active": False}
    if action == "launch":
        return {"lines": [launch(game)] if game else ["Which game?"], "active": bool(_state().get("active"))}
    lines = optimise()
    if game and do_launch:
        lines.append(launch(game))
    return {"lines": lines, "active": True}
