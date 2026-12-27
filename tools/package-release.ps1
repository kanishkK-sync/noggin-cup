# Run from the project root after npm run build:portable.
param([ValidateSet('web','source','both')][string]$Edition='both')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Write-NogginArchive {
  param([string]$Root, [string[]]$Inputs, [string]$Target)
  $output=[System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Target))
  Push-Location -LiteralPath $Root
  try {
    $directory=(Get-Location).Path
    # Enumerate tracked project areas explicitly. Include dotfiles even on non-Windows PowerShell.
    $files=@(foreach ($item in $Inputs) {
      foreach ($entry in (Get-Item -Path $item -Force)) {
        if ($entry.PSIsContainer) { Get-ChildItem -LiteralPath $entry.FullName -File -Recurse -Force }
        else { $entry }
      }
    })
    $expected=@{}
    foreach ($file in $files) {
      $relative=$file.FullName.Substring($directory.Length+1).Replace('\','/')
      if($relative -match '(^|/)(node_modules|\.browsers|artifacts|release|\.env[^/]*|dist|\.git|test-results|coverage)(/|$)'){throw $relative}
      if ($file.Extension -in '.css','.js','.mjs','.html','.json','.svg') {
        $data=[IO.File]::ReadAllText($file.FullName)
        if($data -match '(?i)([a-z]:[\\/]+Users[\\/]|/Users/|/home/[a-z]+/|-----BEGIN (RSA |EC )?PRIVATE KEY-----|AKIA[A-Z0-9]{16}|ghp_[A-Za-z0-9]{36})'){throw "Inspect path or credential in $relative"}
        if($Root -eq 'dist' -and $data -match '__NOGGIN__|@vite/client'){throw "Development code in $relative"}
      }
      $expected[$relative]=$file.FullName
    }
    $stream=[IO.File]::Open($output,[IO.FileMode]::Create)
    try {
      $archive=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
      try {
        foreach($name in ($expected.Keys | Sort-Object)){
          [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$expected[$name],$name)
        }
      } finally { $archive.Dispose() }
    } finally { $stream.Dispose() }
    $archive=[IO.Compression.ZipFile]::OpenRead($output)
    try {
      foreach($entry in $archive.Entries){
        $file=$expected[$entry.FullName]
        if(!$file){throw "Unexpected entry $($entry.FullName)"}
        $inputStream=$entry.Open()
        try {
          if((Get-FileHash -InputStream $inputStream -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash){throw $entry.FullName}
        } finally { $inputStream.Dispose() }
        $expected.Remove($entry.FullName)
      }
      if($expected.Count){throw "Missing files in $Target"}
      Write-Output "Verified $($archive.Entries.Count) files in $Target"
    } finally { $archive.Dispose() }
  } finally { Pop-Location }
}
if($Edition -ne 'source'){
  Write-NogginArchive -Root 'dist' -Inputs @('index.html','assets') -Target 'release/noggin-cup-web.zip'
}
if($Edition -ne 'web'){
  Write-NogginArchive -Root '.' -Inputs @('src','public','docs','tools','tests','.github','LICENSE','.gitattributes','index.html','package.json','package-lock.json','*.config.js','.gitignore','*.md') -Target 'release/noggin-cup-source.zip'
}
