# Trae al PC la copia completa del servidor Ubuntu. La lanza cada dia una tarea de Windows.
$ErrorActionPreference = 'Stop'
$prog = $PSScriptRoot
$dest = Split-Path $prog
$guardar = 14
$log = Join-Path $dest 'registro.txt'
function Apunta($t) { $l = "[{0}] {1}" -f (Get-Date -Format 'dd-MM-yyyy HH:mm'), $t; Add-Content $log $l -Encoding utf8; Write-Output $l }
$tmp = Join-Path $dest 'copia-en-curso.parcial'
$err = Join-Path $dest 'copia-en-curso.txt'
try {
    Copy-Item (Join-Path $prog 'restaurar.sh') $tmp -Force
    $cab = (Get-Item $tmp).Length
    $ssh = "$env:SystemRoot\System32\OpenSSH\ssh.exe"
    cmd /c "`"$ssh`" -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=15 openwebrx `"sudo -n bash -s`" < `"$prog\crear.sh`" >> `"$tmp`" 2> `"$err`""
    if ($LASTEXITCODE -ne 0) {
        $c = $LASTEXITCODE
        $m = Select-String -Path $err -Pattern '^FALTA: .*' | Select-Object -First 1
        if ($m) { throw "la copia sale incompleta. $($m.Line)" }
        throw "el servidor no ha respondido bien (codigo $c)"
    }
    $sal = Get-Content $err -Raw
    if ($sal -notmatch 'SHA256 ([0-9a-f]{64})') { throw 'la copia no ha llegado entera' }
    $esperado = $Matches[1]
    $f = [IO.File]::OpenRead($tmp); [void]$f.Seek($cab, 'Begin')
    $h = ([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($f)) -replace '-', '').ToLower(); $f.Close()
    if ($h -ne $esperado) { throw 'la copia ha llegado danada' }
    $fin = Join-Path $dest ("servidor-{0}.run" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))
    Move-Item $tmp $fin -Force
    Apunta ("Copia correcta: {0} ({1:N0} MB)" -f (Split-Path $fin -Leaf), ((Get-Item $fin).Length / 1MB))
    Get-ChildItem $dest -Filter 'servidor-*.run' | Sort-Object Name -Descending | Select-Object -Skip $guardar | Remove-Item
    Remove-Item $err
    exit 0
} catch {
    Remove-Item $tmp -ErrorAction SilentlyContinue
    Apunta "ERROR: $($_.Exception.Message). Se mantienen las copias anteriores."
    exit 1
}
