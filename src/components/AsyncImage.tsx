import { useEffect, useState, useRef } from 'react';
import * as THREE from 'three';
import { a, useSpring } from '@react-spring/three';

interface AsyncImageProps {
  imageUrl: string;
  width: number;
  height: number;
  delay?: number;
}

export default function AsyncImage({
  imageUrl,
  width,
  height,
  delay = 0,
}: AsyncImageProps) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [opacity, setOpacity] = useState(0);
  const meshRef = useRef<THREE.Mesh>(null);

  // Smooth fade-in animation
  const fadeSpring = useSpring({
    opacity: isLoading ? 0 : 1,
    config: { tension: 80, friction: 20 },
  });

  // --- Async texture loader (Promise-based) ---
  useEffect(() => {
    let mounted = true;

    async function loadImage() {
      await new Promise((res) => setTimeout(res, delay * 1000)); // add delay for natural stagger
      const loader = new THREE.TextureLoader();
      loader.load(
        imageUrl,
        (tex) => {
          if (mounted) {
            tex.minFilter = THREE.LinearFilter;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            setTexture(tex);
            setIsLoading(false);
          }
        },
        undefined,
        () => {
          // fallback in case of error
          loader.load('https://picsum.photos/300/400?blur', (fallbackTex) => {
            if (mounted) {
              setTexture(fallbackTex);
              setIsLoading(false);
            }
          });
        }
      );
    }

    loadImage();
    return () => {
      mounted = false;
    };
  }, [imageUrl, delay]);

  // --- Fade in opacity frame by frame ---
  useEffect(() => {
    if (!meshRef.current || !texture) return;
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0;
    let frame: number;
    const animate = () => {
      mat.opacity = Math.min(mat.opacity + 0.05, 1);
      if (mat.opacity < 1) frame = requestAnimationFrame(animate);
    };
    if (!isLoading) frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [isLoading, texture]);

  // --- Shimmer placeholder while loading ---
  if (isLoading || !texture) {
    return (
      <mesh ref={meshRef}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial>
          <shaderMaterial
            attach="material"
            uniforms={{
              time: { value: 0 },
            }}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              varying vec2 vUv;
              void main() {
                float shimmer = abs(sin(vUv.x * 10.0 + vUv.y * 10.0 + mod(vUv.x + vUv.y, 0.5)));
                vec3 color = mix(vec3(0.9), vec3(1.0), shimmer);
                gl_FragColor = vec4(color, 1.0);
              }
            `}
          />
        </meshBasicMaterial>
      </mesh>
    );
  }

  return (
    <a.mesh ref={meshRef} {...fadeSpring}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={opacity}
        toneMapped={false}
      />
    </a.mesh>
  );
}
