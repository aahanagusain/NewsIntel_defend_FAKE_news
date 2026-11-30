# Start Development Environment for dEFEND Project

$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Get-Location }
$backendPath = Join-Path $scriptDir "backend"
$frontendPath = Join-Path $scriptDir "frontend"
<<<<<<< HEAD
$pythonExe = Join-Path $scriptDir ".venv\Scripts\python.exe"
if (-not (Test-Path $pythonExe)) {
    $pythonExe = "python"
=======
$pythonCandidates = @(
    (Join-Path $scriptDir ".venv312\Scripts\python.exe"),
    (Join-Path $backendPath ".venv\Scripts\python.exe"),
    (Join-Path $backendPath "venv\Scripts\python.exe")
)
$pythonExe = $pythonCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $pythonExe) {
    $pythonCommand = Get-Command python -ErrorAction SilentlyContinue
    if ($pythonCommand) {
        $pythonExe = $pythonCommand.Source
    }
}

if (-not $pythonExe) {
    throw "Python was not found. Install Python or create a project virtual environment."
>>>>>>> 0c3a670f92fef9b4328fffeec5e10862f481e979
}

Write-Host "🚀 Starting dEFEND Backend Server on Port 5001..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PYTHONPATH='$scriptDir;$backendPath'; cd '$backendPath'; & '$pythonExe' app.py"

Start-Sleep -Seconds 3

Write-Host "🎨 Starting dEFEND Frontend Server on Port 3001..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm run dev"

Write-Host "✅ dEFEND System Ready!" -ForegroundColor Green
Write-Host "   Backend API: http://localhost:5001/api/health" -ForegroundColor White
Write-Host "   Frontend UI: http://localhost:3001" -ForegroundColor White
