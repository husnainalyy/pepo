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

/* 🧭 Custom controls that support 2-finger pan, pinch-to-zoom, and mouse drag */
function TrackpadControls() {
  const controlsRef = useRef<any>(null);
  const { camera, gl } = useThree();
  const isDragging = useRef(false);
  const lastMousePosition = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleWheel = (event: WheelEvent) => {
      // Check if it's a pinch zoom gesture (ctrlKey=true on most OS)
      const isPinch = event.ctrlKey;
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
        // Handle mouse wheel scroll → pan (like touch gestures)
        event.preventDefault();

        // Increased sensitivity for mouse wheel to match touch gesture feel
        const deltaX = event.deltaX * 0.05; // Increased for smoother movement
        const deltaY = event.deltaY * 0.05; // Increased for smoother movement

        // Smooth movement with lerp for better feel
        const targetX = controls.target.x + deltaX;
        const targetY = controls.target.y - deltaY;
        const cameraX = camera.position.x + deltaX;
        const cameraY = camera.position.y - deltaY;

        // Apply smooth interpolation
        controls.target.lerp(
          new THREE.Vector3(targetX, targetY, controls.target.z),
          0.9
        );
        camera.position.lerp(
          new THREE.Vector3(cameraX, cameraY, camera.position.z),
          0.9
        );

        controls.update();
      }
    };

    // Mouse drag handlers for panning
    const handleMouseDown = (event: MouseEvent) => {
      isDragging.current = true;
      lastMousePosition.current = { x: event.clientX, y: event.clientY };
      gl.domElement.style.cursor = 'grabbing';
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDragging.current) return;

      event.preventDefault();

      // Calculate delta with higher sensitivity for smooth fast movement
      const deltaX = (event.clientX - lastMousePosition.current.x) * 0.05;
      const deltaY = (event.clientY - lastMousePosition.current.y) * 0.05;

      // Smooth movement with lerp for fluid motion (invert both directions)
      const targetX = controls.target.x - deltaX;
      const targetY = controls.target.y + deltaY;
      const cameraX = camera.position.x - deltaX;
      const cameraY = camera.position.y + deltaY;

      // Apply smooth interpolation for fluid movement
      controls.target.lerp(
        new THREE.Vector3(targetX, targetY, controls.target.z),
        0.9
      );
      camera.position.lerp(
        new THREE.Vector3(cameraX, cameraY, camera.position.z),
        0.9
      );

      lastMousePosition.current = { x: event.clientX, y: event.clientY };
      controls.update();
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      gl.domElement.style.cursor = 'grab';
    };

    // Add event listeners
    gl.domElement.addEventListener('wheel', handleWheel, { passive: false });
    gl.domElement.addEventListener('mousedown', handleMouseDown);
    gl.domElement.addEventListener('mousemove', handleMouseMove);
    gl.domElement.addEventListener('mouseup', handleMouseUp);
    gl.domElement.addEventListener('mouseleave', handleMouseUp);

    // Set initial cursor
    gl.domElement.style.cursor = 'grab';

    return () => {
      gl.domElement.removeEventListener('wheel', handleWheel);
      gl.domElement.removeEventListener('mousedown', handleMouseDown);
      gl.domElement.removeEventListener('mousemove', handleMouseMove);
      gl.domElement.removeEventListener('mouseup', handleMouseUp);
      gl.domElement.removeEventListener('mouseleave', handleMouseUp);
    };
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
