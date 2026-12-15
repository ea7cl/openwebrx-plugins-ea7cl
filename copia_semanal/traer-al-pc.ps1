# Trae a D:\copia owrx la ultima copia semanal del Ubuntu. Mira cada dia; solo baja si hay una nueva.
$ErrorActionPreference = 'Stop'
$dest = 'D:\copia owrx'; $origen = '/home/ea7cl/copia owrx'; $guardar = 4
$ssh = "$env:SystemRoot\System32\OpenSSH\ssh.exe"; $scp = "$env:SystemRoot\System32\OpenSSH\scp.exe"
$log = Join-Path $dest 'registro.txt'; $aviso = Join-Path $dest 'AVISO - LA COPIA FALLA.txt'; $tmp = Join-Path $dest 'en-curso.parcial'
function Apunta($t) { $l = "[{0}] {1}" -f (Get-Date -Format 'dd-MM-yyyy HH:mm'), $t; Add-Content -LiteralPath $log $l -Encoding utf8; Write-Output $l }
function Ultima { Get-ChildItem -LiteralPath $dest -Filter 'openwebrx-instalable-*.run' | Sort-Object Name -Descending | Select-Object -First 1 }
$rc = 0
try {
    if (-not (Test-Path -LiteralPath $dest)) { New-Item -ItemType Directory $dest | Out-Null }
    $n = & $ssh -o BatchMode=yes -o ConnectTimeout=20 openwebrx "cd '$origen' && ls -1 openwebrx-instalable-*.run | sort | tail -1"
    if ($LASTEXITCODE -ne 0 -or $n -notmatch '^openwebrx-instalable-[0-9_-]+\.run$') { throw 'el servidor no responde o no tiene copias' }
    $fin = Join-Path $dest $n
    if (-not (Test-Path -LiteralPath $fin)) {
        if ((Get-PSDrive D).Free -lt 5GB) { throw 'quedan menos de 5 GB libres en el disco D' }
        $h = ((& $ssh -o BatchMode=yes openwebrx "nice -n 19 sha256sum '$origen/$n'") -split ' ')[0]
        & $scp -q -l 240000 -o BatchMode=yes "openwebrx:$origen/$n" $tmp
        if ($LASTEXITCODE -ne 0) { throw 'la copia no ha llegado entera' }
        if ((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne $h) { throw 'la copia ha llegado danada' }
        Move-Item -LiteralPath $tmp $fin
        & $scp -q -o BatchMode=yes "openwebrx:$origen/LEEME.txt" (Join-Path $dest 'LEEME.txt')
        Apunta ("Copia correcta: {0} ({1:N0} MB)" -f $n, ((Get-Item -LiteralPath $fin).Length / 1MB))
        Get-ChildItem -LiteralPath $dest -Filter 'openwebrx-instalable-*.run' | Sort-Object Name -Descending | Select-Object -Skip $guardar | Remove-Item
    }
} catch {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp }
    Apunta "ERROR: $($_.Exception.Message). Se mantienen las copias anteriores."; $rc = 1
}
# Si la ultima copia tiene mas de 9 dias, se deja un aviso bien visible en la carpeta
$u = Ultima
if (-not $u -or $u.Name -notmatch '(\d{4}-\d\d-\d\d)' -or ((Get-Date) - [datetime]$Matches[1]).TotalDays -gt 9) {
    Set-Content -LiteralPath $aviso "Hace mas de una semana que no llega una copia nueva. Mira registro.txt y que el servidor este encendido." -Encoding utf8
} elseif (Test-Path -LiteralPath $aviso) { Remove-Item -LiteralPath $aviso }
exit $rc
