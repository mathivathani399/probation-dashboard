@echo off
echo ============================================
echo Installing Probation Dashboard Dependencies
echo ============================================
echo.

echo [1/2] Installing Backend Dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Backend installation failed
    pause
    exit /b 1
)
echo.
echo Backend installation completed!
echo.

cd ..

echo [2/2] Installing Frontend Dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Frontend installation failed
    pause
    exit /b 1
)
echo.
echo Frontend installation completed!
echo.

cd ..

echo ============================================
echo SUCCESS! All dependencies installed
echo ============================================
echo.
echo Next steps:
echo 1. Set up Google OAuth
echo 2. Update .env files
echo 3. Run: cd backend ^&^& npm run dev
echo 4. Run: cd frontend ^&^& npm run dev
echo.
pause
