param([Parameter(Mandatory=$true)][string]$Archive)
$ErrorActionPreference='Stop'
$game='2f04fbc6098087aba9e18d48f33598e9eb7060b9'
$manifest=Join-Path $PSScriptRoot Inventory.csv
if((Get-FileHash $manifest).Hash -ne '5DBCFEB6B54E4EC340C4013BD84AF32E9BB24F7A7515B5122CDF9CDD96CB0AB9'){throw 'Unexpected inventory'}
$out=Join-Path $PSScriptRoot out
if(Test-Path $out){throw 'Build into a fresh folder. Preserve any saved profiles.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archive).Path)
try{
 $data=Join-Path $out 'Repository-v432'
 $dir=Join-Path $out 'Control Centre\Release'
 New-Item -ItemType Directory -Path $data,$dir,(Join-Path $out 'Browser Profiles\Original'),(Join-Path $out 'Browser Profiles\Development') | Out-Null
 Copy-Item $manifest $data
 foreach($row in Import-Csv $manifest){
  $entry=$zip.GetEntry("Off-Blocks-Airline-Ops-$game/"+$row.Path)
  if(!$entry){throw "Missing $($row.Path)"}
  $source=$entry.Open()
  $sha=[Security.Cryptography.SHA256]::Create()
  try{$hash=[BitConverter]::ToString($sha.ComputeHash($source)).Replace('-','')}finally{$source.Dispose();$sha.Dispose()}
  if($hash -ne $row.SHA256){throw "Unexpected contents for $($row.Path)"}
  foreach($side in 'Baseline','Development'){
   $dest=if($row.Path -eq 'xp/PRN.json'){Join-Path $out "Compatibility-v432\$side\PRN_layout.json"}else{Join-Path $data "$side/$($row.Path)"}
   [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
   [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$dest)
  }
 }
}finally{$zip.Dispose()}
& node "$PSScriptRoot/Maintenance.cjs" $data
if($LASTEXITCODE -or (Get-FileHash "$data/Development/index.html").Hash -ne 'C6B9BF1F5874BDF76D1A98D804E8319B3FE97613AFA2C2A4E40DC2E3A26414DF' -or (Get-FileHash "$data/Development-inventory.csv").Hash -ne 'B8F3F07689FFE0C1115749CB22D17FDF79B0031C9DBB4349A0D271AA43BF90B1'){throw 'Unexpected Development files'}
Push-Location $PSScriptRoot
try{
 $fw="$env:windir\Microsoft.NET\Framework64\v4.0.30319"
 $refs=@("/r:$fw\WPF\WindowsBase.dll","/r:$fw\WPF\PresentationCore.dll","/r:$fw\WPF\PresentationFramework.dll","/r:$fw\WPF\UIAutomationTypes.dll","/r:System.IO.Compression.dll","/r:System.IO.Compression.FileSystem.dll","/r:System.Xaml.dll","/r:Microsoft.VisualBasic.dll","/r:System.Web.Extensions.dll")
 $src=(Get-ChildItem Interface,Browser,Server -Filter *.cs).FullName
 & "$fw\csc.exe" /nologo /warn:4 /warnaserror+ /target:winexe "/out:$dir\OffBlocks.exe" /win32icon:Release\OffBlocks.ico /resource:Interface\Design.png,OffBlocks.Design.png @refs Program.cs @src
 if($LASTEXITCODE){throw 'Build failed'}
 Copy-Item "$PSScriptRoot/Regression.md","$PSScriptRoot/Start here.md" $out
 Copy-Item Release/OffBlocks.exe.config $dir
 Write-Output "$dir\OffBlocks.exe"
}finally{Pop-Location}

