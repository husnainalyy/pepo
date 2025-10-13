'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

interface FloatingCardProps {
  image: any;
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
    const timer = setTimeout(
      () => {
        setIsVisible(true);
      },
      100 + delay * 200
    );
    return () => clearTimeout(timer);
  }, [delay]);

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

  // subtle floating parameters (stable per-instance)
  const amplitudeX = (Math.random() * 8 + 4) * randomValues.direction;
  const amplitudeY = Math.random() * 6 + 3;
  const rotateAmp = Math.random() * 4 - 2; // -2..2 deg
  // shorter duration for a snappier floating effect (1.5..3.5s)
  const floatDuration = Math.random() * 2 + 1.5; // 1.5..3.5s

  return (
    <div
      className="absolute transition-all duration-[3000ms] ease-out"
      style={{
        ...position,
        height,
        width,
        opacity: isVisible ? 1 : 0,
        // Only translate position for entrance; inner element will perform continuous floating
        transform: isVisible
          ? 'translate(0, 0) scale(1)'
          : `translate(calc(50vw - 50% + ${orbitStart.x}px), calc(50vh - 50% + ${orbitStart.y}px)) scale(0.2)`,
        transitionDelay: `${delay}s`,
        filter: isVisible ? 'blur(0px)' : 'blur(4px)',
        transitionProperty: 'all',
        transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy easing for more dynamic feel
      }}
    >
      <motion.div
        className="relative w-full h-full overflow-hidden transition-all duration-300"
        initial={{ scale: 0.98 }}
        animate={
          isVisible
            ? {
                x: [0, amplitudeX, 0, -amplitudeX, 0],
                y: [0, -amplitudeY, 0, amplitudeY, 0],
                rotate: [0, rotateAmp, 0, -rotateAmp, 0],
              }
            : { x: 0, y: 0, rotate: 0 }
        }
        transition={{
          duration: floatDuration,
          repeat: Infinity,
          repeatType: 'loop',
          ease: 'easeInOut',
        }}
        whileHover={{ scale: 1.03 }}
      >
        <Image
          src={image}
          alt="Product"
          fill
          className="object-cover"
          sizes={`${width}`}
        />
      </motion.div>
    </div>
  );
};

export default FloatingCard;
