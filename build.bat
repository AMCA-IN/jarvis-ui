@echo off
rem Builds Jarvis.exe (run this on your Windows PC, in this folder)
python -m pip install -r requirements.txt || goto :err
python -m PyInstaller --noconfirm --clean --onefile --windowed --name Jarvis ^
  --add-data "jarvis-v10.html;." --add-data "extension;extension" ^
  --collect-submodules uvicorn --collect-submodules webview ^
  --hidden-import gamemode --hidden-import providers ^
  app.py || goto :err
echo.
echo Done. Your app is dist\Jarvis.exe
echo Put your .env (GEMINI_API_KEY=...) next to it if you use Gemini, or just add keys in the app (bottom-left button).
pause
exit /b 0
:err
echo Build failed. Scroll up to see why.
pause
