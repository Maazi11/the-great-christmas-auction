# Film render (public edition) – 1920x1080, holdout alpha (VP9) for hall shots – resumable: re-run to continue.
# Set BLENDER (path to blender.exe), FFMPEG and CINEMA_CHARS before running (see README in this folder).
$B = if ($env:BLENDER) { $env:BLENDER } else { 'blender' }; $D = $PSScriptRoot; $env:CINEMA_DIR = $D; $OUT = "$D\clips"
Set-Location $D; New-Item -ItemType Directory -Force $OUT | Out-Null
$LOG = "$D\log_render.txt"
function Log($m) { "$(Get-Date -Format 'HH:mm:ss') $m" | Out-File -Append $LOG }
Log "=== render start"
foreach ($n in 2,3,4,5,6,7,8) {
  if (-not (Test-Path "$D\base_N$n.blend") -or ((Get-Item "$D\base_N$n.blend").LastWriteTime -lt (Get-Item "$D\world.py").LastWriteTime) -or ((Get-Item "$D\base_N$n.blend").LastWriteTime -lt (Get-Item "$D\chars.py").LastWriteTime)) {
    cmd /c "`"$B`" -b --python build_base.py -- $n > log_base$n.txt 2>&1"
    Log "base N${n} - $((Select-String -Path log_base$n.txt -Pattern 'BASE_SAVED','Traceback' | Select-Object -First 2 | ForEach-Object { $_.Line }) -join ' / ')"
  }
}
$jobs = @(
 @('two_maaz',0,295,'1,295'),
 @('two_affan',0,368,'1,368'),
 @('screen_cu',0,398,'1,398'),
 @('stage_dolly',0,248,'74,248'),
 @('hammer_cu',0,86,'7,86'),
 @('tblA_discuss',0,264,'1,216'),
 @('affan_collect',0,240,'89,225'),
 @('affan_laptop',0,168,'17,124'),
 @('maaz_announce',0,168,'1,76'),
 @('tblA_paddle',0,120,'2,110'),
 @('tblB_paddle',0,120,'7,114'),
 @('affan_timer',0,166,'1,166'),
 @('tblA_cheer',0,144,'1,100'),
 @('tblB_cheer',0,144,'1,143'),
 @('tblA_groan',0,144,'1,52'),
 @('tblB_groan',0,156,'1,156'),
 @('winners_stand',0,186,'50,186'),
 @('stage_trophy',0,640,''),
 @('trophy_cu_lift',0,168,''),
 @('trophy_spot',0,159,'1,159'),
 @('stage_watch',0,217,'1,217'),
 @('stage_shirt',0,242,'1,242'),
 @('showcase',0,360,'29,320'),
 @('locked_case_cu',0,124,'31,124'),
 @('hall_applause',4,192,'1,186'),
 @('hall_enter',4,297,'89,297'),
 @('hall_wait',4,240,'1,234'),
 @('hall_applause',5,192,'1,186'),
 @('hall_enter',5,297,'89,297'),
 @('hall_wait',5,240,'1,234'),
 @('hall_applause',3,192,'1,186'),
 @('hall_enter',3,297,'89,297'),
 @('hall_wait',3,240,'1,234'),
 @('hall_applause',6,192,'1,186'),
 @('hall_enter',6,297,'89,297'),
 @('hall_wait',6,240,'1,234'),
 @('hall_applause',2,192,'1,186'),
 @('hall_enter',2,297,'89,297'),
 @('hall_wait',2,240,'1,234'),
 @('hall_applause',7,192,'1,186'),
 @('hall_enter',7,297,'89,297'),
 @('hall_wait',7,240,'1,234'),
 @('hall_applause',8,192,'1,186'),
 @('hall_enter',8,297,'89,297'),
 @('hall_wait',8,240,'1,234'),
 @('plaza_arrival',0,216,'21,198'),
 @('sky_descent',0,438,'165,438')
)
$i = 0
foreach ($j in $jobs) {
  $i++; $shot = $j[0]; $n = [int]$j[1]; $F = $j[2]; $rng = $j[3]
  $name = if ($n -gt 0) { "${shot}_N$n" } else { $shot }; $base = if ($n -gt 0) { $n } else { 4 }
  if (Test-Path "$OUT\$name.meta.json") { Log "[$i/$($jobs.Count)] $name already done"; continue }
  $t = Get-Date
  $smp = if ($n -gt 0) { '10' } else { '12' }
  $a2 = @('-b', "$D\base_N$base.blend", '--python', "$D\render_shot.py", '--', $shot, "$base", $OUT, '--samples', $smp, '--frames', "$F")
  if ($rng) { $a2 += @('--range', $rng) }
  & $B @a2 2>&1 | Where-Object { $_ -notmatch 'Shadow buffer' -and $_ -notmatch '^Fra:' } | Out-File "$D\log12_$name.txt"
  $ok = Test-Path "$OUT\$name.meta.json"
  Log "[$i/$($jobs.Count)] $name $(if ($ok) {'OK'} else {'FAILED'}) in $([int]((Get-Date)-$t).TotalSeconds) s"
}
Log "=== render done"
"RENDER_DONE" | Out-File "$D\RENDER_DONE.txt"
