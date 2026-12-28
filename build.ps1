# Joins src\ into one self-contained file: Realmwright.html
$ErrorActionPreference = 'Stop'
$src = Join-Path $PSScriptRoot 'src'
$read = { param($f) [IO.File]::ReadAllText($f, [Text.Encoding]::UTF8) }
$css = & $read (Join-Path $src 'style.css')
$js = (Get-ChildItem $src -Filter '*.js' | Sort-Object Name | ForEach-Object { & $read $_.FullName }) -join "`n"
if ($js -match '</script') { throw 'A source file contains a closing script tag, which would break the page.' }
$icon = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $src 'icon.png')))
$html = "<!DOCTYPE html>`n<html lang=`"en`">`n<head>`n<meta charset=`"utf-8`">`n<meta name=`"viewport`" content=`"width=device-width,initial-scale=1`">`n<link rel=`"icon`" type=`"image/png`" href=`"data:image/png;base64,$icon`">`n<title>Realmwright</title>`n<style id=`"app-css`">$css</style>`n</head>`n<body>`n<script id=`"app-js`">`n(() => {`n'use strict';`n$js`n})();`n</script>`n</body>`n</html>`n"
$out = Join-Path $PSScriptRoot 'Realmwright.html'
[IO.File]::WriteAllText($out, $html, (New-Object Text.UTF8Encoding $false))
"Built $out ($([math]::Round((Get-Item $out).Length / 1KB)) KB)"
