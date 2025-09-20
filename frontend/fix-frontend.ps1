# Clean and reinstall frontend dependencies
Write-Host "Cleaning up node_modules..." -ForegroundColor Cyan
Set-Location -Path "D:\promotion\railways-ai-system\frontend"

if (Test-Path -Path "node_modules") {
    Remove-Item -Path "node_modules" -Recurse -Force
}
if (Test-Path -Path "package-lock.json") {
    Remove-Item -Path "package-lock.json" -Force
}

Write-Host "Installing dependencies..." -ForegroundColor Cyan
npm install

Write-Host "Installing Leaflet packages..." -ForegroundColor Cyan
npm install leaflet@^1.9.4 react-leaflet@^4.2.1 @types/leaflet@^1.9.0

Write-Host "Starting development server..." -ForegroundColor Cyan
npm start