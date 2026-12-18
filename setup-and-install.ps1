# Refresh PATH to include Node.js
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

Write-Host "Installing Backend Dependencies..." -ForegroundColor Green
Write-Host "This may take 5-10 minutes. Please wait..." -ForegroundColor Yellow
Write-Host ""

cd backend
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Backend dependencies installed successfully!" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "❌ Backend installation failed" -ForegroundColor Red
    Write-Host ""
    exit 1
}

cd ..

Write-Host "Installing Frontend Dependencies..." -ForegroundColor Green
Write-Host "This may take 3-5 minutes. Please wait..." -ForegroundColor Yellow
Write-Host ""

cd frontend
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Frontend dependencies installed successfully!" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "❌ Frontend installation failed" -ForegroundColor Red
    Write-Host ""
    exit 1
}

cd ..

Write-Host ""
Write-Host "🎉 All dependencies installed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Set up Google OAuth at https://console.cloud.google.com/" -ForegroundColor White
Write-Host "2. Update backend/.env with your Google credentials" -ForegroundColor White
Write-Host "3. Update frontend/.env with your Google Client ID" -ForegroundColor White
Write-Host "4. Run the application:" -ForegroundColor White
Write-Host "   - Backend: cd backend && npm run dev" -ForegroundColor Cyan
Write-Host "   - Frontend: cd frontend && npm run dev" -ForegroundColor Cyan
Write-Host ""
