'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Product } from '../app/product';
import { useSpring, a } from '@react-spring/three';

// Function to get favicon URL from any website URL (same as modal)
const getFaviconUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    // Use DuckDuckGo service for better reliability
    return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
  } catch {
    return null;
  }
};

// Function to get website name from URL
const getWebsiteName = (url: string): string => {
  if (!url) return 'Website';

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;

    // Handle encrypted Google Shopping URLs
    if (
      hostname.includes('encrypted-tbn') ||
      hostname.includes('gstatic.com') ||
      url.includes('encrypted-tbn')
    ) {
      return 'Google';
    }

    // Remove www. prefix if present
    const cleanHostname = hostname.replace(/^www\./, '');

    // Split by dots and get the main domain name
    const parts = cleanHostname.split('.');
    if (parts.length >= 2) {
      return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    }

    return cleanHostname.charAt(0).toUpperCase() + cleanHostname.slice(1);
  } catch (error) {
    // If URL parsing fails, return a simplified version
    const simplified = url
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    return simplified.charAt(0).toUpperCase() + simplified.slice(1);
  }
};

// Function to format URL to show website name with .c... format
const formatUrl = (url: string): string => {
  if (!url) return 'Website';

  console.log('Formatting URL:', url); // Debug log

  // Quick check for encrypted URLs before parsing
  if (url.includes('encrypted-tbn') || url.includes('gstatic.com')) {
    console.log('Quick detected Google Shopping URL'); // Debug log
    return 'Google Shopping';
  }

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;

    console.log('Hostname:', hostname); // Debug log

    // Handle encrypted Google Shopping URLs
    if (
      hostname.includes('encrypted-tbn') ||
      hostname.includes('gstatic.com') ||
      url.includes('encrypted-tbn')
    ) {
      console.log('Detected Google Shopping URL'); // Debug log
      return 'Google Shopping';
    }

    // Handle other common shopping sites - show first 2-3 chars + .c...
    if (hostname.includes('amazon')) return 'am.c...';
    if (hostname.includes('ebay')) return 'eb.c...';
    if (hostname.includes('target')) return 'ta.c...';
    if (hostname.includes('walmart')) return 'wa.c...';
    if (hostname.includes('etsy')) return 'et.c...';
    if (hostname.includes('poshmark')) return 'po.c...';
    if (hostname.includes('farfetch')) return 'fa.c...';
    if (hostname.includes('sephora')) return 'se.c...';
    if (hostname.includes('google')) return 'go.c...';

    // Remove www. prefix if present
    const cleanHostname = hostname.replace(/^www\./, '');

    // Split by dots and format
    const parts = cleanHostname.split('.');
    if (parts.length >= 2) {
      const domain = parts[0];
      const extension = parts[parts.length - 1];

      // Format as first 2-3 chars of domain + .c...
      const shortDomain = domain.length > 3 ? domain.substring(0, 3) : domain;
      return `${shortDomain}.c...`;
    }

    // Fallback: use first 2-3 chars of the hostname
    const shortHostname =
      cleanHostname.length > 3 ? cleanHostname.substring(0, 3) : cleanHostname;
    return `${shortHostname}.c...`;
  } catch (error) {
    console.log('URL parsing error:', error); // Debug log
    // If URL parsing fails, return a simplified version with 2-3 chars + .c...
    const simplified = url
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    const shortName =
      simplified.length > 3 ? simplified.substring(0, 3) : simplified;
    return `${shortName}.c...`;
  }
};

// Favicon component for displaying website icons using HTML overlay
function FaviconImage({
  url,
  position,
}: {
  url: string;
  position: [number, number, number];
}) {
  const faviconUrl = getFaviconUrl(url);

  console.log('FaviconImage - URL:', url, 'FaviconURL:', faviconUrl);

  if (!faviconUrl) {
    // Fallback to website name if no favicon URL
    return (
      <Text
        position={position}
        fontSize={0.12}
        color="#000000"
        anchorX="left"
        anchorY="middle"
      >
        {getWebsiteName(url)}
      </Text>
    );
  }

  return (
    <Html position={position} center distanceFactor={10} zIndexRange={[100, 0]}>
      <div
        style={{
          width: '12px',
          height: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img
          src={faviconUrl}
          alt="Website favicon"
          style={{
            width: '12px',
            height: '12px',
            imageRendering: 'crisp-edges',
            borderRadius: '2px',
            display: 'block',
          }}
          onError={(e) => {
            console.log('Favicon failed to load:', faviconUrl);
            e.currentTarget.style.display = 'none';
          }}
          onLoad={() => {
            console.log('Favicon loaded successfully:', faviconUrl);
          }}
        />
      </div>
    </Html>
  );
}

interface ProductSphereProps {
  active: boolean;
  onProductClick: (product: Product) => void;
  products?: any[];
}

// Generate mock data in the structure of the real Product model
const mockProducts: Product[] = Array.from({ length: 100 }, (_, i) => ({
  name: `Product ${i + 1}`,
  link: `https://picsum.photos/300/400?random=${i}`,
  price: Math.floor(Math.random() * 200 + 20),
  discount: Math.random() > 0.6 ? Math.floor(Math.random() * 30) : undefined,
  rating: Math.floor(Math.random() * 5) + 1,
  reviewCount: Math.floor(Math.random() * 500),
  websiteIconUrl: 'https://cdn-icons-png.flaticon.com/512/888/888857.png',
  productUrl: 'https://example.com',
  source: 'Zara',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}));

interface ProductItem {
  data: Product;
  position: [number, number, number];
  scale: number;
  delay: number;
}

export default function ProductSphere({
  active,
  onProductClick,
  products: realProducts = [],
}: ProductSphereProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [productItems, setProductItems] = useState<ProductItem[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    console.log(
      'ProductSphere useEffect triggered - active:',
      active,
      'realProducts.length:',
      realProducts.length
    );
    if (!active || realProducts.length === 0) {
      setProductItems([]);
      return;
    }

    const items: ProductItem[] = [];

    // Use real products instead of mock data
    const productsToUse = realProducts.length > 0 ? realProducts : mockProducts;

    // Add center product
    if (productsToUse.length > 0) {
      items.push({
        data: productsToUse[0],
        position: [0, 0, 0],
        scale: 1,
        delay: 0,
      });
    }

    const layers = [
      { radius: 1.5, count: 4, scale: 1.0 },
      { radius: 3, count: 8, scale: 0.95 },
      { radius: 4, count: 12, scale: 0.9 },
      { radius: 5, count: 20, scale: 0.85 },
      { radius: 6, count: 22, scale: 0.8 },
      { radius: 7, count: 24, scale: 0.75 },
      { radius: 8, count: 28, scale: 0.7 },
      { radius: 9, count: 32, scale: 0.65 },
    ];

    let index = 1; // Start from 1 since we already added the first product
    let delayCounter = 1;

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
      const { radius, count, scale } = layers[layerIndex];
      for (let i = 0; i < count; i++) {
        if (index >= productsToUse.length) break;
        const angle = (i / count) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const z = (Math.random() - 0.5) * 6;

        items.push({
          data: productsToUse[index],
          position: [x, y, z],
          scale,
          delay: delayCounter++ * 0.25,
        });
        index++;
      }
    }

    // Display all products immediately for better UX
    console.log(
      'Setting productItems - total items:',
      items.length,
      'displaying all products'
    );
    setProductItems(items);

    // If there are more than 30 products, show them gradually
    let timeout: NodeJS.Timeout | null = null;
    if (items.length > 30) {
      // Start with first 30
      setProductItems(items.slice(0, 30));

      // Gradually display remaining images with shorter delay for better UX
      timeout = setTimeout(() => {
        const remaining = items.slice(30);
        let newIndex = 0;
        const interval = setInterval(() => {
          setProductItems((prev) => {
            if (newIndex >= remaining.length) {
              clearInterval(interval);
              return prev;
            }
            return [...prev, remaining[newIndex++]];
          });
        }, 100); // Faster animation for remaining products
      }, 2000); // Start showing remaining products after 2 seconds
    }

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [active, realProducts]);

  return (
    <group ref={groupRef}>
      {productItems.map((product, index) => (
        <ProductImage
          key={index}
          product={product.data}
          position={product.position}
          scale={product.scale}
          delay={product.delay}
          isHovered={hoveredIndex === index}
          onHover={() => setHoveredIndex(index)}
          onLeave={() => setHoveredIndex(null)}
          onClick={() => onProductClick(product.data)}
        />
      ))}
    </group>
  );
}

interface ProductImageProps {
  product: Product;
  position: [number, number, number];
  scale: number;
  delay: number;
  isHovered: boolean;
  onHover: () => void;
  onLeave: () => void;
  onClick: () => void;
}

function ProductImage({
  product,
  position,
  scale,
  delay,
  isHovered,
  onHover,
  onLeave,
  onClick,
}: ProductImageProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [visible, setVisible] = useState(false);
  const [opacity, setOpacity] = useState(0);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  // Load image texture
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let imageUrl =
      product.image ||
      product.link ||
      `https://picsum.photos/300/400?random=${Math.random()}`;

    // Ensure imageUrl is a string before calling startsWith
    if (!imageUrl || typeof imageUrl !== 'string') {
      console.warn(
        'Invalid imageUrl:',
        imageUrl,
        'for product:',
        product.name || 'Unknown'
      );
      imageUrl = `https://picsum.photos/300/400?random=${Math.random()}`;
    }

    // Create a proxy URL for external images to avoid CORS issues
    const proxyUrl = imageUrl.startsWith('http')
      ? `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`
      : imageUrl;

    loader.load(
      proxyUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        setTexture(tex);
      },
      undefined,
      (error) => {
        console.warn('Failed to load image:', imageUrl, error);
        // Fallback to a placeholder image
        const fallbackUrl = `https://picsum.photos/300/400?random=${Math.random()}`;
        loader.load(
          fallbackUrl,
          (tex) => {
            tex.minFilter = THREE.LinearFilter;
            setTexture(tex);
          },
          undefined,
          (fallbackError) => {
            console.error('Failed to load fallback image:', fallbackError);
          }
        );
      }
    );
  }, [product.image, product.link]);

  // Delay appearance
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay * 1000);
    return () => clearTimeout(timer);
  }, [delay]);

  // Fade-in effect
  useFrame(() => {
    if (!meshRef.current || !visible) return;
    meshRef.current.scale.set(scale, scale, scale);
    setOpacity((prev) => Math.min(prev + 0.05, 1));
    (meshRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;
  });

  // Hover animation spring (scale + fade)
  const spring = useSpring({
    backgroundOpacity: isHovered ? 1 : 0,
    scaleAnim: isHovered ? 1.05 : 1,
    config: { tension: 200, friction: 15 },
    // instant hide when mouse leaves
    immediate: (key) => key === 'backgroundOpacity' && !isHovered,
  });

  const imageWidth = 1.2;
  const imageHeight = 1.3;

  if (!visible || !texture) return null;

  return (
    <group position={position}>
      {/* Main Image */}
      <a.mesh
        ref={meshRef}
        onPointerOver={onHover}
        onPointerOut={onLeave}
        onClick={onClick}
        scale={spring.scaleAnim.to((s) => [s * scale, s * scale, s * scale])}
      >
        <planeGeometry args={[imageWidth, imageHeight]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          transparent
          opacity={opacity}
        />
      </a.mesh>

      {/* Background - only on hover */}
      {isHovered && (
        <a.mesh position={[0, -0.3, -0.01]}>
          <planeGeometry args={[imageWidth + 0.02, imageHeight + 0.5]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </a.mesh>
      )}

      {/* Rounded border - only on hover */}
      {isHovered && (
        <a.mesh position={[0, -0.3, -0.005]}>
          <planeGeometry args={[imageWidth + 0.2, imageHeight + 0.5]} />
          <meshBasicMaterial
            color="#E5E7EB"
            toneMapped={false}
            transparent
            opacity={0.3}
          />
        </a.mesh>
      )}

      {/* Product Details - only on hover */}
      {isHovered && (
        <Suspense fallback={null}>
          <group>
            {/* Price - Large and prominent */}
            <Text
              position={[-imageWidth / 2 + 0.15, -0.7, 0.1]}
              fontSize={0.18}
              color="#000000"
              anchorX="left"
              anchorY="middle"
              fontWeight="bold"
            >
              ${product.price || '0.00'}
            </Text>

            {/* Favicon Image - Left side */}
            <FaviconImage
              url={product.link || ''}
              position={[-imageWidth / 2 + 0.2, -1.0, 0.1]}
            />

            {/* Website URL - Right side */}
            <Text
              position={[imageWidth / 2 - 0.1, -1.0, 0.1]}
              fontSize={0.15}
              color="#000000"
              anchorX="right"
              anchorY="middle"
            >
              {formatUrl(product.link || '')}
            </Text>
          </group>
        </Suspense>
      )}
    </group>
  );
}
