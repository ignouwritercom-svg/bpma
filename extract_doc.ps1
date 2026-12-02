$word = New-Object -ComObject Word.Application
$doc = $word.Documents.Open("C:\Users\ASUS\Downloads\BPMA 2.doc")
$text = $doc.Content.Text
$text | Out-File -FilePath "e:\bpma\bpma2_content.txt" -Encoding utf8
$doc.Close()
$word.Quit()
Write-Host "Extraction complete!"
