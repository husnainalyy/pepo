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
  modalopen: boolean;
}

function TrackpadControls() {
  const controlsRef = useRef<any>(null);
  const { camera, gl } = useThree();
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const element = gl.domElement;

    const handlePointerDown = (event: PointerEvent) => {
      // Only handle primary touch or mouse
      if (event.pointerType === 'touch' || event.pointerType === 'mouse') {
        isDragging.current = true;
        lastPos.current = { x: event.clientX, y: event.clientY };
        activePointerId.current = event.pointerId;
        element.setPointerCapture(event.pointerId);
        element.style.cursor = 'grabbing';
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDragging.current || activePointerId.current !== event.pointerId)
        return;

      const deltaX = (event.clientX - lastPos.current.x) * 0.05;
      const deltaY = (event.clientY - lastPos.current.y) * 0.05;

      // Move camera & target
      controls.target.lerp(
        new THREE.Vector3(
          controls.target.x - deltaX,
          controls.target.y + deltaY,
          controls.target.z
        ),
        0.9
      );
      camera.position.lerp(
        new THREE.Vector3(
          camera.position.x - deltaX,
          camera.position.y + deltaY,
          camera.position.z
        ),
        0.9
      );

      lastPos.current = { x: event.clientX, y: event.clientY };
      controls.update();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (activePointerId.current === event.pointerId) {
        isDragging.current = false;
        activePointerId.current = null;
        element.releasePointerCapture(event.pointerId);
        element.style.cursor = 'grab';
      }
    };

    const handleWheel = (event: WheelEvent) => {
      const isPinch = event.ctrlKey;
      event.preventDefault();

      if (isPinch) {
        const zoomFactor = 1 + event.deltaY * 0.02;
        const newZ = THREE.MathUtils.clamp(
          camera.position.z * zoomFactor,
          1,
          30
        );
        camera.position.lerp(
          new THREE.Vector3(camera.position.x, camera.position.y, newZ),
          0.35
        );
        controls.update();
      } else {
        const deltaX = event.deltaX * 0.02;
        const deltaY = event.deltaY * 0.02;
        controls.target.lerp(
          new THREE.Vector3(
            controls.target.x + deltaX,
            controls.target.y - deltaY,
            controls.target.z
          ),
          0.9
        );
        camera.position.lerp(
          new THREE.Vector3(
            camera.position.x + deltaX,
            camera.position.y - deltaY,
            camera.position.z
          ),
          0.9
        );
        controls.update();
      }
    };

    // Add listeners
    element.addEventListener('pointerdown', handlePointerDown);
    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerup', handlePointerUp);
    element.addEventListener('wheel', handleWheel, { passive: false });

    element.style.cursor = 'grab';

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerup', handlePointerUp);
      element.removeEventListener('wheel', handleWheel);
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
  modalopen,
}: ProductCanvasProps) {
  return (
    <ErrorBoundary>
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          zIndex: 1,
          pointerEvents: modalopen ? 'none' : 'auto',
        }}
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