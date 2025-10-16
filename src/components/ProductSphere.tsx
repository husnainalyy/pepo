'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Product } from '../app/product';
import { useSpring, a } from '@react-spring/three';

// Function to get favicon URL using Google's reliable favicon service
const getFaviconUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    // Use Google's favicon service - most reliable and CORS-friendly
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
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

    // Handle encrypted Google Shopping / image proxy URLs
    if (
      hostname.includes('encrypted-tbn') ||
      hostname.includes('gstatic.com') ||
      url.includes('encrypted-tbn')
    ) {
      return 'Google';
    }

    // Remove www. prefix
    const cleanHostname = hostname.replace(/^www\./, '');

    // Split by dots and get the main domain name
    const parts = cleanHostname.split('.');
    let name = parts.length >= 2 ? parts[0] : cleanHostname;

    // Capitalize first letter
    name = name.charAt(0).toUpperCase() + name.slice(1);

    //  Truncate if too long
    const maxLength = 10; // adjust as needed for your layout
    if (name.length > maxLength) {
      name = name.slice(0, maxLength - 3) + '...';
    }

    return name;
  } catch (error) {
    // If URL parsing fails, simplify manually
    const simplified = url
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];

    let name = simplified.charAt(0).toUpperCase() + simplified.slice(1);

    const maxLength = 10;
    if (name.length > maxLength) {
      name = name.slice(0, maxLength - 3) + '...';
    }

    return name;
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

// Favicon component for displaying website icons using Google's service
function FaviconImage({
  url,
  position,
}: {
  url: string;
  position: [number, number, number];
}) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url) {
      setFailed(true);
      return;
    }

    const faviconUrl = getFaviconUrl(url);
    if (!faviconUrl) {
      setFailed(true);
      return;
    }

    const loader = new THREE.TextureLoader();
    loader.load(
      faviconUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
        setFailed(false);
      },
      undefined,
      () => {
        // If Google's service fails, just show website name
        setFailed(true);
      }
    );
  }, [url]);

  // Layout sizing
  const containerWidth = 0.6;
  const containerHeight = 0.18;
  const iconWidth = 0.18;
  const websiteName = getWebsiteName(url);

  return (
    <group position={position}>
      {/* Fixed-size "favicon div" */}
      {texture && !failed ? (
        <mesh>
          <planeGeometry args={[iconWidth, containerHeight]} />
          <meshBasicMaterial map={texture} toneMapped={false} transparent />
        </mesh>
      ) : (
        // Show website name only if favicon fails
        <Text
          position={[0.1, 0, 0.01]}
          fontSize={0.1}
          color="#000000"
          anchorX="center"
          anchorY="middle"
        >
          {websiteName}
        </Text>
      )}
    </group>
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
    const productsToUse = realProducts.length > 0 ? realProducts : mockProducts;

    // --- Center image ---
    if (productsToUse.length > 0) {
      items.push({
        data: productsToUse[0],
        position: [0, 0, 0],
        scale: 1,
        delay: 0,
      });
    }

    // --- Circle layers setup ---
    const layers = [
      { radius: 2, count: 6, scale: 1.0 },
      { radius: 4, count: 10, scale: 0.95 },
      { radius: 6, count: 14, scale: 0.9 },
      { radius: 8, count: 18, scale: 0.85 },
      { radius: 10, count: 22, scale: 0.8 },
      { radius: 12, count: 26, scale: 0.75 },
      { radius: 14, count: 30, scale: 0.7 },
    ];

    let index = 1;
    let delayCounter = 1;

    // --- Circular positioning logic (updated) ---
    for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
      const { radius, count, scale } = layers[layerIndex];
      const angleOffset = (Math.PI / count) * (layerIndex % 2 === 0 ? 1 : 0.5); // offset to avoid alignment

      for (let i = 0; i < count; i++) {
        if (index >= productsToUse.length) break;

        // Calculate angle around the circle
        const angle = (i / count) * Math.PI * 2 + angleOffset;

        // Create circular spacing with alternating vertical tilt (so not all lie flat)
        const tilt = Math.sin(angle * 1.5) * 0.6; // small variation to avoid flat plane

        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * 0.9; // slightly elliptical for balance
        const z = Math.sin(angle + layerIndex) * radius * 0.15 + tilt; // depth effect

        items.push({
          data: productsToUse[index],
          position: [x, y, z],
          scale,
          delay: delayCounter++ * 0.25,
        });

        index++;
      }
    }

    // --- Keep your existing display logic ---
    console.log(
      'Setting productItems - total items:',
      items.length,
      'displaying all products'
    );
    setProductItems(items);

    let timeout: NodeJS.Timeout | null = null;
    if (items.length > 30) {
      setProductItems(items.slice(0, 30));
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
        }, 100);
      }, 2000);
    }

    return () => {
      if (timeout) clearTimeout(timeout);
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
  const groupRef = useRef<THREE.Group>(null);
  const [visible, setVisible] = useState(false);
  const [opacity, setOpacity] = useState(0);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [loading, setLoading] = useState(true);

  // Load image texture with proper fallback strategy
  useEffect(() => {
    const loader = new THREE.TextureLoader();

    // Try to get the actual image URL from the product data
    // The product might have image or we need to use a fallback
    const imageUrl =
      product.image || `https://picsum.photos/300/400?random=${Math.random()}`;

    console.log('Loading product image:', {
      name: product.name,
      image: product.image,
      link: product.link,
      finalImageUrl: imageUrl,
    });

    const tryDirectLoad = () => {
      loader.load(
        imageUrl,
        (tex) => {
          console.log('  Image loaded successfully:', imageUrl);
          tex.minFilter = THREE.LinearFilter;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          setTexture(tex);
          setLoading(false);
        },
        undefined,
        () => {
          console.log('  Direct image load failed, trying proxy:', imageUrl);
          tryProxyLoad();
        }
      );
    };

    const tryProxyLoad = () => {
      if (imageUrl.startsWith('http')) {
        const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`;
        loader.load(
          proxyUrl,
          (tex) => {
            console.log('  Image loaded via proxy:', proxyUrl);
            tex.minFilter = THREE.LinearFilter;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            setTexture(tex);
            setLoading(false);
          },
          undefined,
          () => {
            console.log('  Proxy load failed, using fallback');
            tryFallbackLoad();
          }
        );
      } else {
        tryFallbackLoad();
      }
    };

    const tryFallbackLoad = () => {
      const fallbackUrl = `https://picsum.photos/300/400?random=${Math.random()}`;
      loader.load(
        fallbackUrl,
        (tex) => {
          console.log('  Fallback image loaded:', fallbackUrl);
          tex.minFilter = THREE.LinearFilter;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          setTexture(tex);
          setLoading(false);
        },
        undefined,
        () => {
          console.log('  All image loading attempts failed');
          setLoading(false);
        }
      );
    };

    tryDirectLoad();
  }, [product.image, product.link]);

  // Delay appearance
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay * 1000);
    return () => clearTimeout(timer);
  }, [delay]);

  // Fade in smooth
  useFrame(() => {
    if (!meshRef.current || !visible) return;
    setOpacity((prev) => Math.min(prev + 0.05, 1));
    (meshRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;
  });

  // Hover scale
  const spring = useSpring({
    scaleAnim: isHovered ? 1.2 : 1,
    config: { tension: 180, friction: 20 },
  });

  const imageWidth = 1.2;
  const imageHeight = 1.3;

  // 🌟 Shimmer Effect Mesh
  const Shimmer = () => {
    const shimmerRef = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
      if (!shimmerRef.current) return;
      const material = shimmerRef.current.material as THREE.MeshBasicMaterial;
      // Pulse between 0.5–0.9 opacity
      material.opacity = 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.2;
    });

    return (
      <mesh ref={shimmerRef}>
        <planeGeometry args={[imageWidth, imageHeight]} />
        <meshBasicMaterial color="#e0e0e0" transparent opacity={0.6} />
      </mesh>
    );
  };

  return (
    <a.group
      ref={groupRef}
      position={position}
      onPointerOver={onHover}
      onPointerOut={onLeave}
      onClick={onClick}
      scale={spring.scaleAnim.to((s) => [s * scale, s * scale, s * scale])}
    >
      {/* Show shimmer while loading */}
      {(!texture || loading) && <Shimmer />}

      {/* Once loaded, show the real image */}
      {texture && visible && (
        <mesh ref={meshRef}>
          <planeGeometry args={[imageWidth, imageHeight]} />
          <meshBasicMaterial
            map={texture}
            toneMapped={false}
            transparent
            opacity={opacity}
          />
        </mesh>
      )}

      {/* Hover overlay (unchanged) */}
      {isHovered && visible && (
        <>
          <a.mesh position={[0, -0.3, -0.01]}>
            <planeGeometry args={[imageWidth + 0.2, imageHeight + 0.7]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </a.mesh>

          <a.mesh position={[0, -0.3, -0.005]}>
            <planeGeometry args={[imageWidth + 0.2, imageHeight + 0.5]} />
            <meshBasicMaterial
              color="#FFFFFF"
              toneMapped={false}
              transparent
              opacity={0.3}
            />
          </a.mesh>

          {/* Product Details */}
          <Suspense fallback={null}>
            <group position={[-0.15, -0.5, 0.05]}>
              <Text
                position={[-imageWidth / 2 + 0.2, -0.3, 0.05]}
                fontSize={0.2}
                color="#000000"
                anchorX="left"
                anchorY="middle"
                fontWeight="bold"
              >
                ${product.price || '0.00'}
              </Text>

              <FaviconImage
                url={product.link || ''}
                position={[-imageWidth / 2 + 0.3, -0.55, 0.05]}
              />

              <Text
                position={[imageWidth / 2 + 0.1, -0.55, 0.05]}
                fontSize={0.16}
                color="#000000"
                anchorX="right"
                anchorY="middle"
              >
                {formatUrl(product.link || '')}
              </Text>
            </group>
          </Suspense>
        </>
      )}

      {/* Transparent hitbox */}
      {isHovered && (
        <mesh position={[0, -0.3, 0]} onPointerOver={onHover}>
          <planeGeometry args={[imageWidth + 0.4, imageHeight + 0.8]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}
    </a.group>
  );
}
