@echo off
echo ================================
echo Shipwreck Explorer - Quick Start
echo ================================
echo.

:: Check if node_modules exists
if not exist "node_modules" (
    echo [1/4] Installing client dependencies...
    call npm install
) else (
    echo [1/4] Client dependencies already installed
)

:: Check if server/node_modules exists
if not exist "server\node_modules" (
    echo [2/4] Installing server dependencies...
    cd server
    call npm install
    cd ..
) else (
    echo [2/4] Server dependencies already installed
)

:: Check if .env exists
if not exist "server\.env" (
    echo [3/4] Creating .env file...
    copy server\.env.example server\.env
    echo.
    echo WARNING: Please edit server/.env with your Stripe keys!
    echo Get them from: https://dashboard.stripe.com/test/apikeys
    echo.
    pause
) else (
    echo [3/4] .env file already exists
)

echo [4/4] Starting servers...
echo.
echo Starting backend server on http://localhost:3001
echo Starting frontend on http://localhost:5173
echo.
echo Press Ctrl+C to stop servers
echo.

:: Start both servers
start cmd /k "cd server && npm start"
timeout /t 2 /nobreak > nul
npm run dev
