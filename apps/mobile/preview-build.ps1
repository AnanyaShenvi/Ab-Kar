# Build outside OneDrive to avoid locked Flutter-generated directories.
$ErrorActionPreference = 'Stop'
$stage = Join-Path $env:TEMP ('abkar-preview-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $stage | Out-Null
Push-Location $PSScriptRoot
try {
  Copy-Item lib,web,test,assets,pubspec.yaml,pubspec.lock,analysis_options.yaml -Destination $stage -Recurse
  Set-Location $stage
  flutter.bat pub get
  if ($LASTEXITCODE) {throw 'Dependency setup failed'}
  flutter.bat analyze --no-pub
  if ($LASTEXITCODE) {throw 'Analysis failed'}
  flutter.bat test --no-pub
  if ($LASTEXITCODE) {throw 'Widget tests failed'}
  flutter.bat build web --release --no-pub --no-web-resources-cdn --no-wasm-dry-run
  if ($LASTEXITCODE) {throw 'Preview build failed'}
  New-Item -ItemType Directory -Force "$PSScriptRoot\build\web" | Out-Null
  Copy-Item build/web/* -Recurse -Force -Destination "$PSScriptRoot\build\web"
} finally {Pop-Location}

