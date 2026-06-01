@echo off
echo.
echo  *** FileFlow ***
echo.

:: Backend
echo [1/2] Iniciando backend...
cd backend
start "FileFlow Backend" cmd /k "bun run dev"
cd ..

:: Esperar un segundo
timeout /t 2 /nobreak > nul

:: Frontend
echo [2/2] Iniciando frontend...
cd frontend
start "FileFlow Frontend" cmd /k "bun run dev"
cd ..

echo.
echo  Abriendo http://localhost:5173 en 3 segundos...
timeout /t 3 /nobreak > nul
start http://localhost:5173
