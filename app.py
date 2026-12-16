# Jarvis UI for OpenJarvis
# Copyright (c) 2026 MASVAG. Free for noncommercial use.
# Credits: Mathews, Saarang, Vighnesh
# Licensed under the PolyForm Noncommercial License 1.0.0. Keep this notice
# and the credits. Do not claim this as your own work. See LICENSE.
"""Jarvis desktop app: starts the engine (server.py) and shows Jarvis in its own window."""
import shutil, socket, sys, threading, time
from pathlib import Path

import uvicorn

import server

frozen = getattr(sys, "frozen", False)
RES = Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) if frozen else Path(__file__).parent


def copy_extension():
    """The browser extension has to live in a normal folder so your browser can load it."""
    dst = server.HERE / "extension"
    src = RES / "extension"
    if src.exists() and not dst.exists():
        try:
            shutil.copytree(src, dst)
        except Exception as e:
            print("could not copy extension:", e)


def run_engine():
    uvicorn.run(server.app, host="127.0.0.1", port=server.PORT, log_config=None)


def wait_for_engine(timeout=25):
    t = time.time()
    while time.time() - t < timeout:
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", server.PORT)) == 0:
                return True
        time.sleep(0.2)
    return False


if __name__ == "__main__":
    if server.port_in_use():
        print("Jarvis engine already running on port", server.PORT)
    else:
        threading.Thread(target=run_engine, daemon=True).start()
        if not wait_for_engine():
            print("engine did not start"); sys.exit(1)
    copy_extension()
    try:
        import webview
    except Exception as e:
        print("pywebview missing, opening in the browser instead:", e)
        server.open_in_browser(server.URL)
        while True:
            time.sleep(3600)
    store = server.HERE / "webview-data"
    store.mkdir(exist_ok=True)
    webview.create_window("Jarvis", server.URL, width=1280, height=800, min_size=(800, 560), background_color="#000000")
    webview.start(private_mode=False, storage_path=str(store))   # closing the window quits Jarvis
