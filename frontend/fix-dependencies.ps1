# Fix frontend dependencies
Write-Host "Cleaning up node_modules" -ForegroundColor Cyan
Set-Location -Path "D:\promotion\railways-ai-system\frontend"
if (Test-Path -Path "node_modules") {
    Remove-Item -Path "node_modules" -Recurse -Force
}

Write-Host "Reinstalling dependencies with correct React version" -ForegroundColor Cyan
npm install

Write-Host "Checking that react-leaflet is compatible with React" -ForegroundColor Cyan
npm ls react react-leaflet