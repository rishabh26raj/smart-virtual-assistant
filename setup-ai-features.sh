#!/bin/bash

# AI Features Installation Script
# This script sets up all the new AI features for the HR & Employee management system

echo "🚀 Starting AI Features Installation..."
echo ""

# Step 1: Generate Prisma Client
echo "📦 Step 1: Generating Prisma Client..."
npm run db:generate
if [ $? -eq 0 ]; then
  echo "✅ Prisma Client generated successfully"
else
  echo "❌ Failed to generate Prisma Client"
  exit 1
fi
echo ""

# Step 2: Push database schema
echo "📊 Step 2: Pushing database schema..."
npm run db:push
if [ $? -eq 0 ]; then
  echo "✅ Database schema updated successfully"
else
  echo "❌ Failed to push database schema"
  exit 1
fi
echo ""

# Step 3: Check environment variables
echo "🔐 Step 3: Checking environment variables..."
if grep -q "GEMINI_API_KEY" .env.local 2>/dev/null; then
  echo "✅ GEMINI_API_KEY found in .env.local"
else
  echo "⚠️  GEMINI_API_KEY not found in .env.local"
  echo "   Please add: GEMINI_API_KEY=your_key_here"
fi
echo ""

# Step 4: Installation complete
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ AI Features Installation Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📝 Next Steps:"
echo "1. Add GEMINI_API_KEY to .env.local"
echo "2. Run: npm run dev"
echo "3. Test features on dashboard"
echo ""
echo "📖 Documentation:"
echo "- AI_FEATURES_SETUP.md - Detailed technical docs"
echo "- QUICK_START_NEW_FEATURES.md - Quick start guide"
echo ""
echo "🎉 Ready to use new features!"
