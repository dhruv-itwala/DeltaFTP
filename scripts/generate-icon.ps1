Add-Type -AssemblyName System.Drawing
$size = 512
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

# Background rounded rect gradient
$rect = New-Object System.Drawing.Rectangle 16, 16, 480, 480
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(79, 70, 229)), ([System.Drawing.Color]::FromArgb(59, 130, 246)), 45.0

# Draw rounded rect
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 96
$d = $r * 2
$path.AddArc(16, 16, $d, $d, 180, 90)
$path.AddArc(16 + 480 - $d, 16, $d, $d, 270, 90)
$path.AddArc(16 + 480 - $d, 16 + 480 - $d, $d, $d, 0, 90)
$path.AddArc(16, 16 + 480 - $d, $d, $d, 90, 90)
$path.CloseFigure()
$g.FillPath($brush, $path)

# White glowing pen for signals / arrows
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 18
$pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

# Signal Arc 1
$g.DrawArc($pen, 136, 100, 240, 240, 210, 120)
# Signal Arc 2
$g.DrawArc($pen, 180, 144, 152, 152, 210, 120)

# Center Transmitter Dot
$dotBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$g.FillEllipse($dotBrush, 240, 224, 32, 32)

# Transfer Arrows (DeltaFTP Transfer motif)
# Right arrow
$arrowPen1 = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(238, 242, 255)), 20
$arrowPen1.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$arrowPen1.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($arrowPen1, 140, 330, 360, 330)
$g.DrawLine($arrowPen1, 320, 290, 360, 330)
$g.DrawLine($arrowPen1, 320, 370, 360, 330)

# Left arrow
$arrowPen2 = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(199, 210, 254)), 20
$arrowPen2.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$arrowPen2.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($arrowPen2, 360, 400, 140, 400)
$g.DrawLine($arrowPen2, 180, 360, 140, 400)
$g.DrawLine($arrowPen2, 180, 440, 140, 400)

if (-not (Test-Path 'assets')) {
  New-Item -ItemType Directory -Path 'assets' | Out-Null
}

$bmp.Save('assets/icon.png', [System.Drawing.Imaging.ImageFormat]::Png)

# Also generate a valid .ico file containing 16, 32, 48, 64, 128, 256 pixel mipmaps
$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream 'assets/icon.ico', ([System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$icon.Dispose()

$g.Dispose()
$bmp.Dispose()
Write-Host "Icons generated successfully at assets/icon.png and assets/icon.ico"

