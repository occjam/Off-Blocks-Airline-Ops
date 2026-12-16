# Prints fingerprints for a human review. This script never installs or approves files.
param([Parameter(Mandatory=$true)][string]$Archive,[Parameter(Mandatory=$true)][string]$Commit,[Parameter(Mandatory=$true)][string]$Version)
$ErrorActionPreference='Stop'
if($Commit -cnotmatch '^[a-f0-9]{40}$' -or $Version -cnotmatch '^v[0-9]{1,8}$'){throw 'Expected a full lowercase commit and a version such as v433'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archive).Path)
$sha=[Security.Cryptography.SHA256]::Create()
try{
 $prefix="Off-Blocks-Airline-Ops-$Commit/"
 $rows=[Collections.Generic.SortedDictionary[string,string]]::new([StringComparer]::Ordinal)
 $index=$null
 foreach($entry in $zip.Entries){
  if(!$entry.FullName.StartsWith($prefix,[StringComparison]::Ordinal)){throw 'Archive revision mismatch'}
  $p=$entry.FullName.Substring($prefix.Length)
  if(!$p -or $p.EndsWith('/') -or $p -cmatch '^(docs|testbed|\.github)/'){continue}
  if($p -ne '.nojekyll' -and $p -notmatch '^(?:[a-z0-9_-]+/)*[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$'){throw "Unsupported path $p"}
  $s=$entry.Open()
  try{$h=[BitConverter]::ToString($sha.ComputeHash($s)).Replace('-','')}finally{$s.Dispose()}
  if($p -ceq 'index.html'){$index=$h}
  $rows.Add($p,('"'+$p+'","game","'+$entry.Length+'","-","'+$h+'"'))
 }
 if(!$index){throw 'No game index'}
 $csv='"Path","Category","Bytes","GitBlob","SHA256"'+[char]10+($rows.Values -join [char]10)+[char]10
 $Commit
 $Version
 [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($csv))).Replace('-','')
 $index
}finally{$sha.Dispose();$zip.Dispose()}
