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

## Credits
Made by **MASVAG**: Mathews, Saarang and Vighnesh.
Built on OpenJarvis. Thanks to its authors.

## License
Free to use, change and share for **noncommercial** purposes under the
[PolyForm Noncommercial License 1.0.0](LICENSE). You must keep the credits to MASVAG
(Mathews, Saarang, Vighnesh), you may not sell it or use it commercially, and you may not
claim this project as your own. Want to use it commercially? Ask us first.
