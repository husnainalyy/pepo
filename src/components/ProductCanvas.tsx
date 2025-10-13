'use client';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import ProductSphere from './ProductSphere';
import ErrorBoundary from './ErrorBoundary';

interface ProductCanvasProps {
  loading: boolean;
  active: boolean;
  onProductClick: (product: any) => void;
  products?: any[];
}

export default function ProductCanvas({
  loading,
  active,
  onProductClick,
  products = [],
}: ProductCanvasProps) {
  return (
    <ErrorBoundary>
      <style jsx>{`
        .product-card-background {
          background: #fffef8cc;
          backdrop-filter: blur(4px);
          box-shadow: 0px 0px 24px 0px #00000040;
          border-radius: 8px;
        }
      `}</style>
      <div
        className="absolute inset-0 w-full h-full pointer-events-auto"
        style={{ zIndex: 1 }}
      >
        <Canvas
          onWheel={(e) => e.stopPropagation()}
          gl={{
            alpha: true,
            antialias: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
          style={{
            background: '#F0F0F0',
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={50} />

          {/* Lighting */}
          <ambientLight intensity={1.0} />
          <directionalLight position={[10, 10, 5]} intensity={0.5} />

          {/* Product 3D Space */}
          <ProductSphere
            active={active && !loading}
            onProductClick={onProductClick}
            products={products}
          />

          {/* User Controls - Pan and Zoom only */}
          <OrbitControls
            enableZoom={true}
            enablePan={true}
            enableRotate={false}
            enableDamping={true}
            dampingFactor={0.05}
            minDistance={1}
            maxDistance={40}
            panSpeed={1}
            zoomSpeed={1.2}
            mouseButtons={{
              LEFT: 2,
              MIDDLE: 1,
              RIGHT: undefined,
            }}
            touches={{
              ONE: 1,
              TWO: 2,
            }}
          />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
