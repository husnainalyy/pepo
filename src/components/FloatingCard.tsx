'use client';
import { useEffect, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';

interface FloatingCardProps {
  image: StaticImageData | string;
  delay: number;
  height: string;
  width: string;
  position: {
    top?: string;
    left?: string;
    right?: string;
    bottom?: string;
  };
}

const FloatingCard = ({
  image,
  delay,
  height,
  width,
  position,
}: FloatingCardProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [randomValues] = useState(() => ({
    angle: Math.random() * 360, // Random starting angle on the orbit
    orbitRadius: Math.random() * 150 + 50, // Random orbit distance from center
    revolutions: Math.random() * 2 + 1.5, // 1.5-3.5 revolutions around center
    direction: Math.random() > 0.5 ? 1 : -1, // Clockwise or counterclockwise
  }));

  useEffect(() => {
    // Trigger animation after component mounts
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Calculate orbital starting position (revolving around center point)
  const getOrbitStartPosition = () => {
    // Start angle in radians
    const startAngle = randomValues.angle * (Math.PI / 180);
    const radius = randomValues.orbitRadius;

    // Calculate x, y position on the orbit circle
    const x = Math.cos(startAngle) * radius;
    const y = Math.sin(startAngle) * radius;

    return { x, y };
  };

  const orbitStart = getOrbitStartPosition();

  return (
    <div
      className="absolute transition-all duration-[3000ms] ease-out"
      style={{
        ...position,
        height,
        width,
        opacity: isVisible ? 1 : 0,
        // Only translate position, no rotation on the card itself
        transform: isVisible
          ? 'translate(0, 0) scale(1)'
          : `translate(calc(50vw - 50% + ${orbitStart.x}px), calc(50vh - 50% + ${orbitStart.y}px)) scale(0.2)`,
        transitionDelay: `${delay}s`,
        filter: isVisible ? 'blur(0px)' : 'blur(4px)',
        transitionProperty: 'all',
        transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy easing for more dynamic feel
      }}
    >
      <div className="relative w-full h-full overflow-hidden  transition-all duration-300 hover:scale-105">
        <Image
          src={image}
          alt="Product"
          fill
          className="object-cover"
          sizes={`${width}`}
        />
      </div>
    </div>
  );
};

export default FloatingCard;
