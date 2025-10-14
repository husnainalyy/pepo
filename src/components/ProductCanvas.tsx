'use client';
import { Canvas, useThree } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import ProductSphere from './ProductSphere';
import ErrorBoundary from './ErrorBoundary';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';

interface ProductCanvasProps {
  loading: boolean;
  active: boolean;
  onProductClick: (product: any) => void;
  products?: any[];
}

/* 🧭 Custom controls that support 2-finger pan and pinch-to-zoom */
function TrackpadControls() {
  const controlsRef = useRef<any>(null);
  const { camera, gl } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleWheel = (event: WheelEvent) => {
      // Check if it's a pinch zoom gesture (ctrlKey=true on most OS)
      const isPinch = event.ctrlKey;
      console.log(isPinch)

      if (isPinch) {
        // Pinch zoom (faster, smoother)
        event.preventDefault();

        // Increased sensitivity
        const zoomFactor = 1 + event.deltaY * 0.009; // faster zoom
        const newZ = THREE.MathUtils.clamp(
          camera.position.z * zoomFactor,
          1,
          30
        );

        // Slightly stronger lerp factor (more responsive)
        camera.position.lerp(
          new THREE.Vector3(camera.position.x, camera.position.y, newZ),
          0.35
        );
        controls.update();
      } else {
        // Handle two-finger scroll → pan
        event.preventDefault();

        const deltaX = event.deltaX * 0.005;
        const deltaY = event.deltaY * 0.005;

        controls.target.x += deltaX;
        controls.target.y -= deltaY;
        camera.position.x += deltaX;
        camera.position.y -= deltaY;

        controls.update();
      }
    };

    gl.domElement.addEventListener('wheel', handleWheel, { passive: false });
    return () => gl.domElement.removeEventListener('wheel', handleWheel);
  }, [camera, gl]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={false}             
      enablePan={false}              
      enableRotate={false}
      enableDamping={true}
      dampingFactor={0.05}
      minDistance={1}
      maxDistance={40}
    />
  );
}

export default function ProductCanvas({
  loading,
  active,
  onProductClick,
  products = [],
}: ProductCanvasProps) {
  return (
    <ErrorBoundary>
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
          <ambientLight intensity={1.0} />
          <directionalLight position={[10, 10, 5]} intensity={0.5} />
          <ProductSphere
            active={active && !loading}
            onProductClick={onProductClick}
            products={products}
          />
          <TrackpadControls />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
