# Quick Setup Script for .env.local
# Run this in PowerShell: .\setup-env.ps1

Write-Host "🔧 Setting up .env.local with Perplexity API keys..." -ForegroundColor Cyan

$envContent = @"
# MongoDB
MONGODB_URI=your-mongodb-uri-here

# RapidAPI (unified key for Poshmark, Farfetch, Target, Sephora)
RAPIDAPI_KEY=your-rapidapi-key-here

# SerpAPI
SERPAPI_KEY=your-serpapi-key-here

# Perplexity AI - 3 Dedicated API Keys (One for Each Price Tier)
# 💎 Luxury tier: For Gucci, Prada, Louis Vuitton, Chanel, Dior, Saint Laurent, Balenciaga, Versace, Givenchy, Burberry
PERPLEXITY_LUXURY_API_KEY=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

# 👔 Mid-range tier: For Zara, H&M, ASOS, Mango, Urban Outfitters, COS, Massimo Dutti, AllSaints, & Other Stories, Reiss
PERPLEXITY_MIDRANGE_API_KEY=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

# 💰 Budget tier: For SHEIN, Forever 21, Boohoo, Target, Walmart, Old Navy, Gap, Uniqlo, PrettyLittleThing, Missguided
PERPLEXITY_BUDGET_API_KEY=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

# ScrapingBee (for scraping product details from URLs)
SCRAPINGBEE_API_KEY=your-scrapingbee-key-here

# OpenAI (for search categorization)
OPENAI_API_KEY=your-openai-key-here
"@

# Check if .env.local already exists
if (Test-Path ".env.local") {
    Write-Host "⚠️  .env.local already exists!" -ForegroundColor Yellow
    $response = Read-Host "Do you want to overwrite it? (y/n)"
    if ($response -ne 'y') {
        Write-Host "❌ Cancelled. Existing .env.local was not modified." -ForegroundColor Red
        exit
    }
}

# Create .env.local file
$envContent | Out-File -FilePath ".env.local" -Encoding utf8 -NoNewline

Write-Host "✅ Successfully created .env.local!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Open .env.local in your editor"
Write-Host "   2. Replace the placeholder values:"
Write-Host "      - MONGODB_URI"
Write-Host "      - RAPIDAPI_KEY"
Write-Host "      - SERPAPI_KEY"
Write-Host "      - SCRAPINGBEE_API_KEY"
Write-Host "      - OPENAI_API_KEY"
Write-Host ""
Write-Host "✅ Perplexity keys are already configured:" -ForegroundColor Green
Write-Host "   💎 Luxury:    pplx-IpBOX..." -ForegroundColor Magenta
Write-Host "   👔 Mid-range: pplx-yh8iw..." -ForegroundColor Blue
Write-Host "   💰 Budget:    pplx-Mw9lu..." -ForegroundColor Yellow
Write-Host ""
Write-Host "🚀 After editing .env.local, restart your dev server!" -ForegroundColor Cyan

