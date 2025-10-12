'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { Product } from '../app/product';
import { useSpring, a } from '@react-spring/three';

interface ProductSphereProps {
  active: boolean;
  onProductClick: (product: Product) => void;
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
}: ProductSphereProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!active) {
      setProducts([]);
      return;
    }

    const items: ProductItem[] = [];
    items.push({
      data: mockProducts[0],
      position: [0, 0, 0],
      scale: 1,
      delay: 0,
    });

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

    let index = 0;
    let delayCounter = 0;

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
      const { radius, count, scale } = layers[layerIndex];
      for (let i = 0; i < count; i++) {
        if (index >= mockProducts.length) break;
        const angle = (i / count) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const z = (Math.random() - 0.5) * 6;

        items.push({
          data: mockProducts[index],
          position: [x, y, z],
          scale,
          delay: delayCounter++ * 0.25,
        });
        index++;
      }
    }

    // Display first 30 immediately
    setProducts(items.slice(0, 30));

    // Gradually display remaining images
    const timeout = setTimeout(() => {
      const remaining = items.slice(30);
      let newIndex = 0;
      const interval = setInterval(() => {
        setProducts((prev) => {
          if (newIndex >= remaining.length) {
            clearInterval(interval);
            return prev;
          }
          return [...prev, remaining[newIndex++]];
        });
      }, 250);
    }, 30000);

    return () => clearTimeout(timeout);
  }, [active]);

  return (
    <group ref={groupRef}>
      {products.map((product, index) => (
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
    loader.load(product.link, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      setTexture(tex);
    });
  }, [product.link]);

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

  const imageWidth = 1;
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

      {/* Background */}
      {isHovered && (
        <a.mesh position={[0, -0.2, -0.01]}>
          <planeGeometry args={[imageWidth + 0.15, imageHeight + 0.5]} />
          <a.meshBasicMaterial transparent opacity={spring.backgroundOpacity} />
        </a.mesh>
      )}

      {/* Product Details */}
      {isHovered && (
        <Suspense fallback={null}>
          <group>
            <Text
              position={[-imageWidth / 2 + 0.05, -0.75, 0.02]}
              fontSize={0.12}
              color="black"
              anchorX="left"
              anchorY="middle"
              font="/fonts/Geist-Regular.ttf"
            >
              ${product.price}
            </Text>

            <Text
              position={[-imageWidth / 2 + 0.05, -0.95, 0.02]}
              fontSize={0.1}
              color="black"
              anchorX="left"
              anchorY="middle"
              font="/fonts/Geist-Regular.ttf"
            >
              {product.source}
            </Text>

            <Text
              position={[-imageWidth / 2 + 0.5, -0.95, 0.02]}
              fontSize={0.1}
              color="black"
              anchorX="left"
              anchorY="middle"
              font="/fonts/Geist-Regular.ttf"
            >
              {product.source}
            </Text>
          </group>
        </Suspense>
      )}
    </group>
  );
}
