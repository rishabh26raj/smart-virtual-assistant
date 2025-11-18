# AI Features Installation Script for Windows
# This script sets up all the new AI features for the HR & Employee management system

Write-Host "🚀 Starting AI Features Installation..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Generate Prisma Client
Write-Host "📦 Step 1: Generating Prisma Client..." -ForegroundColor Yellow
npm run db:generate
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Prisma Client generated successfully" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to generate Prisma Client" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 2: Push database schema
Write-Host "📊 Step 2: Pushing database schema..." -ForegroundColor Yellow
npm run db:push
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Database schema updated successfully" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to push database schema" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 3: Check environment variables
Write-Host "🔐 Step 3: Checking environment variables..." -ForegroundColor Yellow
$envFile = Get-Content .env.local -ErrorAction SilentlyContinue
if ($envFile -match "GEMINI_API_KEY") {
    Write-Host "✅ GEMINI_API_KEY found in .env.local" -ForegroundColor Green
} else {
    Write-Host "⚠️  GEMINI_API_KEY not found in .env.local" -ForegroundColor Yellow
    Write-Host "   Please add: GEMINI_API_KEY=your_key_here" -ForegroundColor Yellow
}
Write-Host ""

# Step 4: Installation complete
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host "✨ AI Features Installation Complete!" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""
Write-Host "📝 Next Steps:" -ForegroundColor White
Write-Host "1. Add GEMINI_API_KEY to .env.local" -ForegroundColor White
Write-Host "2. Run: npm run dev" -ForegroundColor White
Write-Host "3. Test features on dashboard" -ForegroundColor White
Write-Host ""
Write-Host "📖 Documentation:" -ForegroundColor White
Write-Host "- AI_FEATURES_SETUP.md - Detailed technical docs" -ForegroundColor Gray
Write-Host "- QUICK_START_NEW_FEATURES.md - Quick start guide" -ForegroundColor Gray
Write-Host ""
Write-Host "🎉 Ready to use new features!" -ForegroundColor Green
