$content = Get-Content "D:\promotion\railways-ai-system\backend\prisma\schema.prisma" -Raw
$newContent = $content -replace '@default\(dbgenerated\("uuid_generate_v4\(\)"\)\)', '@default(uuid())'
$newContent | Set-Content "D:\promotion\railways-ai-system\backend\prisma\schema.prisma"