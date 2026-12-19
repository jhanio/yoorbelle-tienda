@echo off
chcp 65001 >nul
cd /d "%~dp0"
where git >nul 2>nul || (echo Falta instalar Git: https://git-scm.com/download/win & pause & exit /b 1)
where gh >nul 2>nul || (echo Falta instalar GitHub CLI: https://cli.github.com & pause & exit /b 1)
gh auth status >nul 2>nul || gh auth login --web --git-protocol https
if not exist .git git init -b main
git add .
git commit -m "Tienda Yoorbelle" 
gh repo create yoorbelle-tienda --private --source=. --remote=origin --push
if errorlevel 1 git push -u origin main
echo.
echo Listo. Repositorio subido a GitHub.
pause
