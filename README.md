# Jarvis UI for OpenJarvis

A themed desktop and web interface for [OpenJarvis](https://github.com/open-jarvis/OpenJarvis)
(replace this link with the real OpenJarvis repo URL): animated AI cores, voice mode with a
wake word, a model switcher, game mode and a browser bridge extension.

## Features
- Animated cores with their own theme and background: Jarvis, Ultron, Friday, Neo, Noir
- Core selector with switch cutscenes and per-core settings profiles
- Voice mode: wake word, live transcription, level bar under the core
- Model switcher: local models (Ollama, LM Studio) or any provider via API key
- Game mode: optimise the PC and launch a chosen game
- Minimised badge, orbiting clock and timer cores, focus mode
- Optional browser extension for tab control and screen sight
- Packages into a standalone Windows `.exe` with its own window

## Requirements
- Windows 10/11
- Python 3.10+

## Run from source
```
pip install -r requirements.txt
python app.py
```

## Build the .exe
Run `build.bat`. The app is created at `dist\Jarvis.exe`.

## API keys
Add keys inside the app (the model button, bottom-left). They are saved only on your PC in
`providers.json` next to the app, which is excluded from git. Never commit keys.

## Credits and installation guide  
Made by **MASVAG**: Mathews, Saarang and Vighnesh.
Built on OpenJarvis. Thanks to its authors.
Jarvis beginner's guide
Part 1: Install

Step 1: Install Python (one time)

Go to python.org/downloads and download the latest Python (3.10 or newer).
Run the installer. Tick the box "Add Python to PATH" at the bottom of the first screen, then click Install Now.

Step 2: Download Jarvis

Go to your repo: github.com/AMCA-IN/jarvis-ui
Click the green Code button, then Download ZIP.
Right-click the ZIP, choose Extract All, and open the extracted folder (you should see app.py inside).

Step 3: Open Command Prompt in that folder
Click the folder's address bar, type cmd, and press Enter.

Step 4: Install the parts Jarvis needs. Run this and wait until it finishes (it can take a few minutes):

pip install -r requirements.txt
Part 2: Run it
python app.py

A Jarvis window opens. To start it again later, repeat Step 3 and run python app.py. Closing the window quits Jarvis.

Part 3: Give it a brain (add a model)

Jarvis needs an AI model to talk to. Pick one:

Option A: Gemini (free key, easiest)

Go to Google AI Studio and create a new API key.
In Jarvis, click the model button (bottom-left).
Choose Gemini, paste your key, and save.

Option B: Local and free, no key
Install Ollama or LM Studio, download a model in it, then pick Ollama (local) or LM Studio (local) in the same model menu.
## License
Free to use, change and share for **noncommercial** purposes under the
[PolyForm Noncommercial License 1.0.0](LICENSE). You must keep the credits to MASVAG
(Mathews, Saarang, Vighnesh), you may not sell it or use it commercially, and you may not
claim this project as your own. Want to use it commercially? Ask us first.
