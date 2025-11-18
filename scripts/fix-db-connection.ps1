# Script to help fix database connection issues

Write-Host "🔍 Diagnosing database connection..." -ForegroundColor Cyan

$envFile = ".env"
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    $dbUrlMatch = [regex]::Match($envContent, 'DATABASE_URL="([^"]+)"')
    
    if ($dbUrlMatch.Success) {
        $dbUrl = $dbUrlMatch.Groups[1].Value
        Write-Host "Current DATABASE_URL found" -ForegroundColor Green
        
        # Check if it's Supabase
        if ($dbUrl -like "*supabase.co*") {
            Write-Host "⚠️  Supabase connection detected" -ForegroundColor Yellow
            Write-Host ""
            Write-Host "Possible issues:" -ForegroundColor Yellow
            Write-Host "1. Supabase project might be paused" -ForegroundColor White
            Write-Host "2. Network/firewall blocking connection" -ForegroundColor White
            Write-Host "3. Connection string might need updating" -ForegroundColor White
            Write-Host ""
            Write-Host "Solutions:" -ForegroundColor Cyan
            Write-Host "A. Check Supabase dashboard: https://supabase.com/dashboard" -ForegroundColor White
            Write-Host "B. Verify project is active (not paused)" -ForegroundColor White
            Write-Host "C. Get fresh connection string from Supabase Settings > Database" -ForegroundColor White
            Write-Host ""
            Write-Host "Or use local PostgreSQL:" -ForegroundColor Cyan
            Write-Host "1. Install PostgreSQL: https://www.postgresql.org/download/windows/" -ForegroundColor White
            Write-Host "2. Create database: CREATE DATABASE smart_assistant_db;" -ForegroundColor White
            Write-Host "3. Update .env: DATABASE_URL=`"postgresql://postgres:postgres@localhost:5432/smart_assistant_db`"" -ForegroundColor White
        }
    } else {
        Write-Host "❌ DATABASE_URL not found in .env" -ForegroundColor Red
    }
} else {
    Write-Host "❌ .env file not found" -ForegroundColor Red
}

