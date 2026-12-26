@echo off
cd /d "%~dp0"
start "" http://127.0.0.1:8140/
python -m http.server 8140 --bind 127.0.0.1
