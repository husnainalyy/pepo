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
  const lastTouchDistance = useRef(0);
  const lastTouchCenter = useRef({ x: 0, y: 0 });
  const touchStartTime = useRef(0);
  const touchStartPosition = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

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

    // Touch event handlers for mobile (separate from mouse)
    const handleTouchStart = (event: TouchEvent) => {
      // Only prevent default for multi-touch gestures, not single touch
      if (event.touches.length > 1) {
        event.preventDefault();
      }

      if (event.touches.length === 1) {
        // Single touch - record initial position and time for tap detection
        touchStartTime.current = Date.now();
        touchStartPosition.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
        };
        hasMoved.current = false;
        isDragging.current = false; // Don't start dragging immediately
        lastTouchCenter.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
        };
      } else if (event.touches.length === 2) {
        // Two touches - start pinch zoom
        isDragging.current = false;
        const touch1 = event.touches[0];
        const touch2 = event.touches[1];

        // Calculate distance between touches
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        lastTouchDistance.current = distance;

        // Calculate center point
        lastTouchCenter.current = {
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2,
        };
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        const touch = event.touches[0];
        const deltaX = touch.clientX - touchStartPosition.current.x;
        const deltaY = touch.clientY - touchStartPosition.current.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        // If moved more than 10 pixels, consider it a drag
        if (distance > 10) {
          hasMoved.current = true;
          isDragging.current = true;
        }
      }

      // Only prevent default if we're actually dragging or doing multi-touch
      if (isDragging.current || event.touches.length > 1) {
        event.preventDefault();
      }

      if (event.touches.length === 1 && isDragging.current) {
        // Single touch - panning
        const touch = event.touches[0];
        const deltaX = (touch.clientX - lastTouchCenter.current.x) * 0.05;
        const deltaY = (touch.clientY - lastTouchCenter.current.y) * 0.05;

        // Smooth movement with lerp for fluid motion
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

        lastTouchCenter.current = { x: touch.clientX, y: touch.clientY };
        controls.update();
      } else if (event.touches.length === 2) {
        // Two touches - pinch zoom
        const touch1 = event.touches[0];
        const touch2 = event.touches[1];

        // Calculate distance between touches
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );

        if (lastTouchDistance.current > 0) {
          // Calculate zoom factor
          const zoomFactor = distance / lastTouchDistance.current;
          const newZ = THREE.MathUtils.clamp(
            camera.position.z / zoomFactor,
            1,
            30
          );

          // Apply zoom
          camera.position.lerp(
            new THREE.Vector3(camera.position.x, camera.position.y, newZ),
            0.35
          );
          controls.update();
        }

        lastTouchDistance.current = distance;

        // Calculate center point for potential panning
        lastTouchCenter.current = {
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2,
        };
      }
    };

    const handleTouchEnd = (event: TouchEvent) => {
      // Check if this was a tap (short duration, no movement)
      const touchDuration = Date.now() - touchStartTime.current;
      const wasTap = !hasMoved.current && touchDuration < 300; // 300ms max for tap

      // Only prevent default if we were actually dragging
      if (isDragging.current) {
        event.preventDefault();
      }

      if (event.touches.length === 0) {
        // All touches ended
        isDragging.current = false;
        lastTouchDistance.current = 0;
        hasMoved.current = false;

        // If it was a tap, allow the click event to propagate
        if (wasTap) {
          // Don't prevent default, let the click event fire
          return;
        }
      } else if (event.touches.length === 1) {
        // One touch ended, switch to single touch mode
        isDragging.current = true;
        lastTouchDistance.current = 0;
        lastTouchCenter.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
        };
      }
    };

    // Add event listeners
    gl.domElement.addEventListener('wheel', handleWheel, { passive: false });
    gl.domElement.addEventListener('mousedown', handleMouseDown);
    gl.domElement.addEventListener('mousemove', handleMouseMove);
    gl.domElement.addEventListener('mouseup', handleMouseUp);
    gl.domElement.addEventListener('mouseleave', handleMouseUp);

    // Touch event listeners for mobile
    gl.domElement.addEventListener('touchstart', handleTouchStart, {
      passive: false,
    });
    gl.domElement.addEventListener('touchmove', handleTouchMove, {
      passive: false,
    });
    gl.domElement.addEventListener('touchend', handleTouchEnd, {
      passive: false,
    });

    // Set initial cursor
    gl.domElement.style.cursor = 'grab';

    return () => {
      gl.domElement.removeEventListener('wheel', handleWheel);
      gl.domElement.removeEventListener('mousedown', handleMouseDown);
      gl.domElement.removeEventListener('mousemove', handleMouseMove);
      gl.domElement.removeEventListener('mouseup', handleMouseUp);
      gl.domElement.removeEventListener('mouseleave', handleMouseUp);

      // Remove touch event listeners
      gl.domElement.removeEventListener('touchstart', handleTouchStart);
      gl.domElement.removeEventListener('touchmove', handleTouchMove);
      gl.domElement.removeEventListener('touchend', handleTouchEnd);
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
            background: '#FFFF',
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
