import { NextRequest, NextResponse } from 'next/server';
import { BraveSearchIntegration } from '@/services/integrations/brave';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || 'fashion dress';
    
    console.log(`🧪 Testing Brave Search with query: ${query}`);
    
    const brave = new BraveSearchIntegration();
    
    // Test basic search
    const basicResult = await brave.searchProducts(query, 20);
    console.log(`✅ Basic search: ${basicResult.success ? 'Success' : 'Failed'}`);
    if (basicResult.success) {
      console.log(`📊 Found ${basicResult.data?.length || 0} products`);
    }
    
    // Test brand-targeted search
    const brandResult = await brave.searchWithBrandTargeting(query, 20);
    console.log(`✅ Brand search: ${brandResult.success ? 'Success' : 'Failed'}`);
    if (brandResult.success) {
      console.log(`📊 Found ${brandResult.data?.length || 0} products`);
    }
    
    return NextResponse.json({
      success: true,
      query,
      basicSearch: {
        success: basicResult.success,
        productCount: basicResult.data?.length || 0,
        error: basicResult.error,
      },
      brandSearch: {
        success: brandResult.success,
        productCount: brandResult.data?.length || 0,
        error: brandResult.error,
      },
      sampleProducts: basicResult.data?.slice(0, 3) || [],
    });
    
  } catch (error) {
    console.error('❌ Brave test error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
