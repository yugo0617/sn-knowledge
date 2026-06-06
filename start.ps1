# SN Knowledge Startup Script
$ErrorActionPreference = "Continue"
$BackendDir     = "$PSScriptRoot\backend"
$CloudflaredExe = "C:\Users\yugo0\cloudflared.exe"
$CfLog          = "$env:TEMP\sn_cf.log"
$BrSysId        = "2867b0f983ddcfd0507f57d6feaad38e"

# Read .env
$envContent  = Get-Content "$BackendDir\.env" -Encoding UTF8
function Get-EnvVal($key) {
    $line = $envContent | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
    if ($line) { return $line.Split("=",2)[1] }
    return ""
}
$SN_INSTANCE = Get-EnvVal "SN_INSTANCE"
$SN_USER     = Get-EnvVal "SN_USER"
$SN_PASSWORD = Get-EnvVal "SN_PASSWORD"
$Auth        = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${SN_USER}:${SN_PASSWORD}"))
$SnHeaders   = @{ Authorization = "Basic $Auth"; "Content-Type" = "application/json"; Accept = "application/json" }

# Step 1: Kill existing processes
Write-Host "[1/4] Stopping existing processes..." -ForegroundColor Cyan
Get-Process -Name "node","cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1

# Step 2: Start cloudflared and get URL
Write-Host "[2/4] Starting Cloudflare tunnel..." -ForegroundColor Cyan
Remove-Item $CfLog -ErrorAction SilentlyContinue
Start-Process -FilePath $CloudflaredExe `
    -ArgumentList "tunnel --url http://localhost:3000 --logfile $CfLog" `
    -WindowStyle Hidden

$PublicUrl = $null
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path $CfLog) {
        $m = Select-String -Path $CfLog -Pattern "https://[a-z0-9\-]+\.trycloudflare\.com" -ErrorAction SilentlyContinue
        if ($m) { $PublicUrl = $m.Matches[0].Value; break }
    }
}
if (-not $PublicUrl) { Write-Host "ERROR: Could not get Cloudflare URL" -ForegroundColor Red; exit 1 }
Write-Host "  URL: $PublicUrl" -ForegroundColor Green

# Step 3: Update ServiceNow Business Rule
Write-Host "[3/4] Updating ServiceNow Business Rule..." -ForegroundColor Cyan

$webhookUrl = "$PublicUrl/webhook/update-set-complete"
$jsScript   = @'
(function executeRule(current, previous) {
  if (!current.state.changesTo("complete")) return;
  var req = new sn_ws.RESTMessageV2();
  req.setEndpoint("WEBHOOK_URL_PLACEHOLDER");
  req.setHttpMethod("POST");
  req.setRequestHeader("Content-Type", "application/json");
  req.setRequestBody(JSON.stringify({ sys_id: current.sys_id.toString(), name: current.name.toString() }));
  try { gs.info("SN Knowledge: " + req.execute().getStatusCode()); }
  catch (e) { gs.error("SN Knowledge error: " + e.message); }
})(current, previous);
'@
$jsScript = $jsScript -replace "WEBHOOK_URL_PLACEHOLDER", $webhookUrl

$patchObj  = @{ script = $jsScript }
$patchJson = $patchObj | ConvertTo-Json -Depth 2

$updateOk = $false
try {
    Invoke-RestMethod -Uri "$SN_INSTANCE/api/now/table/sys_script/$BrSysId" `
        -Method PATCH -Headers $SnHeaders -Body $patchJson | Out-Null
    $updateOk = $true
} catch {
    Write-Host "  WARNING: Business Rule update failed: $_" -ForegroundColor Yellow
}
if ($updateOk) { Write-Host "  Business Rule updated OK" -ForegroundColor Green }

# Step 4: Start backend server
Write-Host "[4/4] Starting backend server..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c cd /d `"$BackendDir`" && npm run dev" `
    -WindowStyle Normal
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "=== Ready ===" -ForegroundColor Green
Write-Host "Local  : http://localhost:3000"
Write-Host "Public : $PublicUrl"
Write-Host "Open sn-knowledge.html in your browser."
Write-Host ""
