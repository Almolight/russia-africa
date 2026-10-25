$ErrorActionPreference = "Stop"
$gotovy = "d:\Projects\Россия - Африка\Готовы"
$outDir = "d:\Projects\Россия - Африка\_deck_analysis\folder_pdf"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$map = @{
  "Алжир" = "algeria"
  "Ангола" = "angola"
  "Гамбия" = "the-gambia"
  "Гана" = "ghana"
  "Гвинея-Биссау" = "guinea-bissau"
  "Лесото" = "lesotho"
  "Либерия" = "liberia"
  "Мавритания" = "mauritania"
  "Мали" = "mali"
  "Сенегал" = "senegal"
  "Танзания" = "tanzania"
  "Того" = "togo"
  "Тунис" = "tunisia"
  "Эсватини" = "eswatini"
}

$pp = New-Object -ComObject PowerPoint.Application
$pp.Visible = 1
try {
  Get-ChildItem $gotovy -Directory | ForEach-Object {
    $folder = $_.Name
    $cid = $map[$folder]
    if (-not $cid) {
      if ($folder -like "Кот*") { $cid = "cote-d-ivoire" }
      else { Write-Host "skip $folder"; return }
    }
    $pptx = Get-ChildItem $_.FullName -Filter "*.pptx" | Where-Object {
      $_.Name -notmatch '_EN|_FR|slide_EN|slide_FR'
    } | Select-Object -First 1
    if (-not $pptx) { Write-Host "no pptx $folder"; return }
    $pdf = Join-Path $outDir "$cid.pdf"
    Write-Host "convert $cid <- $($pptx.Name)"
    $pres = $pp.Presentations.Open($pptx.FullName, $true, $false, $false)
    $pres.SaveAs($pdf, 32)
    $pres.Close()
  }
}
finally {
  $pp.Quit()
  [System.Runtime.Interopservices.Marshal]::ReleaseComObject($pp) | Out-Null
}
Write-Host "done"
