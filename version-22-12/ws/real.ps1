param($f,$o)
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$t=[IO.File]::ReadAllText($f,[Text.Encoding]::UTF8).Replace("`r",'')
$cases=New-Object Collections.ArrayList; $buf=$null
foreach($l in $t.Split("`n")){ if($buf -ne $null){$buf+="`n"+$l; if($l.StartsWith("'@")){[void]$cases.Add($buf);$buf=$null}} elseif($l.EndsWith("@'")){$buf=$l} elseif($l){[void]$cases.Add($l)} }
$RESX=foreach($ZZ in $cases){ $RRR=''; try{ $RRR=(. ([scriptblock]::Create($ZZ)) | Out-String -Width 118) }catch{$RRR='ERR '+$_.ToString()}; [pscustomobject]@{c=$ZZ;r=$RRR} }
[IO.File]::WriteAllText($o,($RESX|ConvertTo-Json -Depth 3),(New-Object Text.UTF8Encoding $false))

