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

  // enhanced floating parameters with wider range but no rotation (stable per-instance)
  const amplitudeX = (Math.random() * 30 + 18) * randomValues.direction; // even more horizontal movement
  const amplitudeY = Math.random() * 24 + 12; // even more vertical movement
  const rotateAmp = 0; // no rotation - keep cards straight
  // slightly slower animation for a more fluid effect (0.9..2.1s)
  const floatDuration = Math.random() * 1.2 + 0.9; // 0.9..2.1s - slightly slower animation

  return (
    <div
      className="absolute transition-all duration-[3000ms] ease-out"
      style={{
        ...position,
        height,
        width,
        opacity: isVisible ? 1 : 0,
        transitionDelay: `${delay}s`,
        filter: isVisible ? 'blur(0px)' : 'blur(4px)',
        transitionProperty: 'all',
        transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy easing for more dynamic feel
      }}
    >
      <motion.div
        className="relative w-full h-full overflow-hidden transition-all duration-300"
        initial={{ scale: 0.98 }}
        // animate={
        //   isVisible
        //     ? {
        //         x: [0, amplitudeX, 0, -amplitudeX, 0],
        //         y: [0, -amplitudeY, 0, amplitudeY, 0],
        //         // No rotation applied - cards stay straight
        //       }
        //     : { x: 0, y: 0 }
        // }
        // transition={{
        //   duration: floatDuration,
        //   repeat: Infinity,
        //   repeatType: 'loop',
        //   ease: 'easeInOut',
        // }}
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
