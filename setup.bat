@echo off
REM Personal RAG System - Complete Setup & Run Script (Windows)

echo.
echo ╔════════════════════════════════════════╗
echo ║  Personal RAG System - Setup Script    ║
echo ║  Memory-Augmented Learning Assistant   ║
echo ╚════════════════════════════════════════╝
echo.

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ✗ Node.js is not installed
    exit /b 1
)

echo ✓ Node.js found
for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
echo   Version: %NODE_VER%

REM Setup Backend
echo.
echo Setting up Backend...
cd backend
echo   Installing dependencies...
call npm install

if not exist .env (
    echo   Creating .env file...
    copy .env.example .env
    echo   ⚠ Please update .env with your GROQ_API_KEY
)

cd ..

REM Setup Frontend
echo.
echo Setting up Frontend...
cd frontend
echo   Installing dependencies...
call npm install

if not exist .env.local (
    echo   Creating .env.local file...
    (
        echo REACT_APP_API_URL=http://localhost:5000/api
    ) > .env.local
)

cd ..

echo.
echo ✓ Setup Complete!
echo.
echo To start the application:
echo.
echo 1. Backend ^(Terminal 1^):
echo    cd backend ^&^& npm run dev
echo.
echo 2. Frontend ^(Terminal 2^):
echo    cd frontend ^&^& npm start
echo.
echo 3. Run Experiments ^(Terminal 3^):
echo    cd backend ^&^& node experiments.js
echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
