# PowerShell script to set up local PostgreSQL database

Write-Host "🚀 Setting up local PostgreSQL database..." -ForegroundColor Green

# Check if Docker is available
$dockerAvailable = Get-Command docker -ErrorAction SilentlyContinue

if ($dockerAvailable) {
    Write-Host "✅ Docker found. Setting up PostgreSQL container..." -ForegroundColor Green
    
    # Check if container already exists
    $existingContainer = docker ps -a --filter "name=smart-assistant-postgres" --format "{{.Names}}"
    
    if ($existingContainer -eq "smart-assistant-postgres") {
        Write-Host "📦 Container exists. Starting it..." -ForegroundColor Yellow
        docker start smart-assistant-postgres
    } else {
        Write-Host "📦 Creating new PostgreSQL container..." -ForegroundColor Yellow
        docker run --name smart-assistant-postgres `
            -e POSTGRES_PASSWORD=postgres `
            -e POSTGRES_USER=postgres `
            -e POSTGRES_DB=smart_assistant_db `
            -p 5432:5432 `
            -d postgres:15
        
        Write-Host "⏳ Waiting for database to be ready..." -ForegroundColor Yellow
        Start-Sleep -Seconds 5
    }
    
    Write-Host "✅ PostgreSQL is running on localhost:5432" -ForegroundColor Green
    Write-Host ""
    Write-Host "Update your .env file with:" -ForegroundColor Cyan
    Write-Host 'DATABASE_URL="postgresql://postgres:postgres@localhost:5432/smart_assistant_db"' -ForegroundColor White
    Write-Host ""
    Write-Host "Then run: npm run db:push" -ForegroundColor Cyan
} else {
    Write-Host "❌ Docker not found. Please install Docker Desktop:" -ForegroundColor Red
    Write-Host "   https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Or install PostgreSQL locally:" -ForegroundColor Yellow
    Write-Host "   https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
}

