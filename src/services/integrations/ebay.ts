import axios from 'axios';
import { ApiResponse } from '@/types/product';

export class EbayApiIntegration {
  private appId: string;
  private certId: string;
  private source = 'ebay';
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    const appId = process.env.EBAY_APP_ID;
    const certId = process.env.EBAY_CERT_ID;

    if (!appId || !certId) {
      throw new Error(
        'EBAY_APP_ID and EBAY_CERT_ID environment variables are required'
      );
    }

    this.appId = appId;
    this.certId = certId;
  }

  /**
   * Get OAuth 2.0 access token for eBay Buy APIs
   * Tokens are cached and reused until they expire
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      // Request new OAuth token
      const credentials = Buffer.from(`${this.appId}:${this.certId}`).toString(
        'base64'
      );

      const response = await axios.post(
        'https://api.ebay.com/identity/v1/oauth2/token',
        'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${credentials}`,
          },
          timeout: 10000,
        }
      );

      const token = response.data.access_token;
      this.accessToken = token;
      // Set expiry to 5 minutes before actual expiry for safety
      this.tokenExpiry = Date.now() + (response.data.expires_in - 300) * 1000;

      return token;
    } catch (error: any) {
      throw new Error(
        `Failed to get eBay OAuth token: ${error.response?.data?.error_description || error.message}`
      );
    }
  }

  async searchProducts(query: string, limit = 25): Promise<ApiResponse<any[]>> {
    try {
      if (
        !this.appId ||
        !this.certId ||
        this.appId === 'your_ebay_app_id_here'
      ) {
        const errorMsg =
          'eBay credentials not configured. Please add EBAY_APP_ID and EBAY_CERT_ID to .env.local';
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Get OAuth token
      const token = await this.getAccessToken();

      // Call eBay Browse API
      const searchParams = new URLSearchParams({
        q: query,
        limit: Math.min(limit, 200).toString(), // eBay allows up to 200
        filter: 'conditions:{NEW}', // Only new items
      });

      const response = await axios.get(
        `https://api.ebay.com/buy/browse/v1/item_summary/search?${searchParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
            'X-EBAY-C-ENDUSERCTX':
              'affiliateCampaignId=<ePNCampaignId>,affiliateReferenceId=<referenceId>',
          },
          timeout: 30000,
        }
      );

      const data = response.data;
      const ebayItems = data.itemSummaries || [];

      if (!Array.isArray(ebayItems)) {
        const errorMsg = `Expected itemSummaries to be an array, got ${typeof ebayItems}`;
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (ebayItems.length === 0) {
        const errorMsg = 'No eBay items found for this query';
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Convert eBay Browse API results to our product format
      const products = ebayItems
        .slice(0, limit)
        .map((item: any, index: number) => {
          // Extract price
          const price = item.price?.value
            ? parseFloat(item.price.value)
            : this.parsePrice(item.price?.convertedFromValue);

          // Extract image
          const imageUrl =
            item.image?.imageUrl || item.thumbnailImages?.[0]?.imageUrl || '';

          // Extract condition
          const condition = item.condition || 'New';

          // Extract seller
          const seller = item.seller?.username || 'eBay Seller';

          return {
            name: item.title || `eBay Product ${index + 1}`,
            description: `${condition} - Seller: ${seller}`,
            category: this.categorizeProduct(query),
            price: price,
            brand: this.extractBrand(item.title || ''),
            link: item.itemWebUrl || item.itemAffiliateWebUrl || '',
            image: imageUrl,
            rating: 0, // Browse API doesn't include ratings in search results
            reviews: 0, // Browse API doesn't include review counts in search results
            source: 'ebay',
            rawData: {
              itemId: item.itemId,
              condition: condition,
              seller: seller,
              shippingCost:
                item.shippingOptions?.[0]?.shippingCost?.value || '0',
              buyingOptions: item.buyingOptions || [],
              linkSource: 'ebay_direct',
              isDirectRetailerLink: true,
              retailerName: 'eBay',
            },
          };
        });

      // Filter out products without valid data
      const validProducts = products.filter((product) => {
        const hasImage = product.image && product.image.trim() !== '';
        const hasLink = product.link && product.link.trim() !== '';
        const hasValidLink = hasLink && product.link.includes('ebay.com');
        return hasImage && hasValidLink;
      });

      console.log(
        `✅ eBay: Sending ${validProducts.length} products to frontend`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No eBay items found with valid images and links',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error: any) {
      const errorMsg = `eBay API error: ${error.response?.data?.errors?.[0]?.message || error.message || 'Unknown error'}`;
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  private parsePrice(priceStr: string | number | undefined): number {
    if (!priceStr) return 0;

    if (typeof priceStr === 'number') {
      return priceStr;
    }

    // Handle various price formats
    const cleaned = priceStr.replace(/[$,]/g, '');
    const match = cleaned.match(/(\d+\.?\d*)/);
    if (match) {
      return parseFloat(match[1]);
    }
    return 0;
  }

  private extractBrand(title: string): string {
    const commonBrands = [
      'Nike',
      'Adidas',
      'Puma',
      'Apple',
      'Samsung',
      'Sony',
      'Canon',
      'Nikon',
      'Dell',
      'HP',
      'Lenovo',
      'Microsoft',
      'LG',
      'Bose',
      'JBL',
      'Under Armour',
      'New Balance',
      'Reebok',
      'Asics',
      'Jordan',
      'Vans',
      'Converse',
    ];

    for (const brand of commonBrands) {
      if (title.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }

    return 'eBay Seller';
  }

  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();

    if (
      lowerQuery.includes('phone') ||
      lowerQuery.includes('mobile') ||
      lowerQuery.includes('smartphone')
    ) {
      return 'Electronics';
    } else if (
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('computer')
    ) {
      return 'Computers';
    } else if (lowerQuery.includes('camera') || lowerQuery.includes('photo')) {
      return 'Cameras';
    } else if (
      lowerQuery.includes('shoe') ||
      lowerQuery.includes('sneaker') ||
      lowerQuery.includes('footwear')
    ) {
      return 'Footwear';
    } else if (
      lowerQuery.includes('watch') ||
      lowerQuery.includes('timepiece')
    ) {
      return 'Watches';
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('apparel')
    ) {
      return 'Clothing';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('furniture') ||
      lowerQuery.includes('decor')
    ) {
      return 'Home & Garden';
    } else if (
      lowerQuery.includes('jewelry') ||
      lowerQuery.includes('necklace') ||
      lowerQuery.includes('ring')
    ) {
      return 'Jewelry';
    } else if (lowerQuery.includes('toy') || lowerQuery.includes('game')) {
      return 'Toys & Games';
    } else if (lowerQuery.includes('sport') || lowerQuery.includes('fitness')) {
      return 'Sports';
    } else {
      return 'General';
    }
  }
}
