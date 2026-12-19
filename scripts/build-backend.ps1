# Builds every backend module's jar (tests skipped).
# Uses Maven from PATH; set $env:MVN to point at another mvn (for example IntelliJ's bundled one).
$ErrorActionPreference = 'Stop'
$backend = Resolve-Path "$PSScriptRoot\..\backend"
$mvn = if ($env:MVN) { $env:MVN } else { 'mvn' }
$modules = 'eureka-server','user-service','saloon-service','category-service','service-offering','booking-service','payment-service','notifications','review','gateway-server'
foreach ($m in $modules) {
  Write-Host "=== building $m" -ForegroundColor Cyan
  & $mvn -q -f "$backend\$m\pom.xml" -DskipTests package
  if ($LASTEXITCODE -ne 0) { throw "build failed: $m" }
}
Write-Host 'All modules built.' -ForegroundColor Green
