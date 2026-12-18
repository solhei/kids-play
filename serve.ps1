# 手元で動かすための簡易サーバー（Windows / Python なしでも使える）
#   powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8000]
# そのあと http://localhost:8000/ を開く。Ctrl+C で止める
param([int]$Port = 8000)

$root = $PSScriptRoot
$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json'
  '.webmanifest' = 'application/manifest+json'
  '.png' = 'image/png'
  '.svg' = 'image/svg+xml'
  '.ico' = 'image/x-icon'
}

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "http://localhost:$Port/ で公開中（Ctrl+C で終了）"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContextAsync()
    while (-not $context.Wait(500)) {} # Ctrl+C を受け付けるため、少しずつ待つ
    $context = $context.Result
    $response = $context.Response
    $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
    if ($path -eq '' -or $path.EndsWith('/')) { $path += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))

    if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      if ($type) { $response.ContentType = $type }
      $response.Headers['Cache-Control'] = 'no-cache'
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
      $status = 200
    } else {
      $response.StatusCode = $status = 404
    }
    Write-Host "$status /$path"
    $response.Close()
  }
} finally {
  $listener.Stop()
}
