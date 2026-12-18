# Install Backend Dependencies
Write-Host "Installing backend dependencies..." -ForegroundColor Green
Set-Location backend
npm install

Write-Host "`nBackend dependencies installed!" -ForegroundColor Green

# Go back to root
Set-Location ..

# Install Frontend Dependencies
Write-Host "`nInstalling frontend dependencies..." -ForegroundColor Green
Set-Location frontend
npm install

Write-Host "`nFrontend dependencies installed!" -ForegroundColor Green

# Go back to root
Set-Location ..

Write-Host "`n✅ All dependencies installed successfully!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Set up Google OAuth credentials" -ForegroundColor White
Write-Host "2. Update backend/.env with Google Client ID and Secret" -ForegroundColor White
Write-Host "3. Update frontend/.env with Google Client ID" -ForegroundColor White
Write-Host "4. Run 'npm run dev' to start the application" -ForegroundColor White
