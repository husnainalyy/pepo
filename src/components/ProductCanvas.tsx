'use client';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import ProductSphere from './ProductSphere';

interface ProductCanvasProps {
  loading: boolean;
  active: boolean;
  onProductClick: (product: any) => void;
}

export default function ProductCanvas({
  loading,
  active,
  onProductClick,
}: ProductCanvasProps) {
  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas onWheel={(e) => e.stopPropagation()}>
        <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={50} />

        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <color attach="background" args={['#ececec']} />

        {/* Product 3D Space */}
        <ProductSphere
          active={active && !loading}
          onProductClick={onProductClick}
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
  );
}
