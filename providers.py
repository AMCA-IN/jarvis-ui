# Jarvis UI for OpenJarvis
# Copyright (c) 2026 MASVAG. Free for noncommercial use.
# Credits: Mathews, Saarang, Vighnesh
# Licensed under the PolyForm Noncommercial License 1.0.0. Keep this notice
# and the credits. Do not claim this as your own work. See LICENSE.
"""Model providers for Jarvis. Anything that speaks the OpenAI chat format works:
OpenAI, NVIDIA, Gemini, OpenRouter, Groq, DeepSeek, Ollama, LM Studio, or any custom URL.
Settings are saved in providers.json next to the app (API keys stay on your PC)."""
import json, re, threading
from pathlib import Path

PRESETS = [
    {"name": "Gemini", "base_url": "https://generativelanguage.googleapis.com/v1beta/openai"},
    {"name": "OpenAI (ChatGPT)", "base_url": "https://api.openai.com/v1"},
    {"name": "NVIDIA", "base_url": "https://integrate.api.nvidia.com/v1"},
    {"name": "Anthropic (Claude)", "base_url": "https://api.anthropic.com/v1"},
    {"name": "OpenRouter", "base_url": "https://openrouter.ai/api/v1"},
    {"name": "Groq", "base_url": "https://api.groq.com/openai/v1"},
    {"name": "DeepSeek", "base_url": "https://api.deepseek.com"},
    {"name": "Ollama (local)", "base_url": "http://localhost:11434/v1", "local": True},
    {"name": "LM Studio (local)", "base_url": "http://localhost:1234/v1", "local": True},
    {"name": "Custom", "base_url": ""},
]


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "provider"


class Store:
    def __init__(self, folder, gemini_key="", gemini_model=""):
        self.file = Path(folder) / "providers.json"
        self.lock = threading.Lock()
        self.data = {"active": "gemini", "providers": []}
        try:
            self.data = json.loads(self.file.read_text(encoding="utf-8"))
        except Exception:
            pass
        if not any(p["id"] == "gemini" for p in self.data["providers"]):
            self.data["providers"].insert(0, {"id": "gemini", "name": "Gemini", "base_url": PRESETS[0]["base_url"],
                                              "api_key": gemini_key, "model": gemini_model})
        else:
            g = next(p for p in self.data["providers"] if p["id"] == "gemini")
            if not g.get("api_key") and gemini_key:
                g["api_key"] = gemini_key
        self.save()

    def save(self):
        try:
            self.file.write_text(json.dumps(self.data, indent=2), encoding="utf-8")
        except Exception as e:
            print("could not save providers.json:", e)

    def get(self, pid):
        return next((p for p in self.data["providers"] if p["id"] == pid), None)

    def active(self):
        return self.get(self.data["active"]) or self.data["providers"][0]

    def public(self):
        out = []
        for p in self.data["providers"]:
            k = p.get("api_key", "")
            out.append({"id": p["id"], "name": p["name"], "base_url": p["base_url"], "model": p.get("model", ""),
                        "has_key": bool(k), "key_hint": ("..." + k[-4:]) if len(k) > 8 else ("set" if k else "")})
        return {"active": self.data["active"], "providers": out, "presets": PRESETS}

    def upsert(self, d):
        with self.lock:
            name = (d.get("name") or "").strip() or "Custom"
            pid = d.get("id") or _slug(name)
            p = self.get(pid)
            if not p:
                base = pid; n = 2
                while self.get(pid):
                    pid = f"{base}-{n}"; n += 1
                p = {"id": pid, "name": name, "base_url": "", "api_key": "", "model": ""}
                self.data["providers"].append(p)
            p["name"] = name
            p["base_url"] = (d.get("base_url") or p["base_url"]).strip().rstrip("/")
            if d.get("api_key"):          # empty means keep the saved key
                p["api_key"] = d["api_key"].strip()
            if "model" in d:
                p["model"] = (d["model"] or "").strip()
            p.pop("no_tools", None)
            self.save()
            return p["id"]

    def select(self, pid):
        with self.lock:
            if self.get(pid):
                self.data["active"] = pid; self.save(); return True
            return False

    def delete(self, pid):
        with self.lock:
            if pid == "gemini":
                return False
            self.data["providers"] = [p for p in self.data["providers"] if p["id"] != pid]
            if self.data["active"] == pid:
                self.data["active"] = "gemini"
            self.save(); return True

    def mark_no_tools(self, pid):
        p = self.get(pid)
        if p:
            p["no_tools"] = True
