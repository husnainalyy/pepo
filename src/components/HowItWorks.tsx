'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import bg1 from '@/assets/bg1.png';
import bg2 from '@/assets/bg2.png';
import bg3 from '@/assets/bg3.png';

const steps = [
  {
    number: '01',
    title: 'Search anything and get as descriptive as possible',
    image: bg1,
  },
  {
    number: '02',
    title:
      'Visualize hundreds of products across various stores just like you do in a mall',
    image: bg2,
  },
  {
    number: '03',
    title: 'See what other people are searching and find the hottest trends',
    image: bg3,
  },
];

const HowItWorks = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return; // only run in client

    const handleScroll = () => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const scrollAreaHeight = window.innerHeight * 3;

      if (rect.top > 0) {
        setScrollProgress(0);
      } else {
        const scrolled = Math.abs(rect.top);
        const progress = scrolled / scrollAreaHeight;
        setScrollProgress(Math.max(0, Math.min(1, progress)));
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative p-24"
      style={{ height: '400vh' }}
    >
      <div className="my-12 mt-48 sm:my-16 md:my-20 sticky top-0 h-screen flex items-center">
        <section className="w-full px-4 sm:px-6 md:px-12 lg:px-[50px] flex flex-col lg:flex-row justify-between items-center font-inter-tight gap-8 lg:gap-12">
          {(() => {
            const activeIndex = Math.min(
              steps.length - 1,
              Math.floor(scrollProgress * steps.length)
            );
            const activeImage = steps[activeIndex].image;

            return (
              <motion.img
                key={activeImage.src}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="w-full lg:w-[50%] object-contain rounded-lg max-w-lg lg:max-w-none mx-auto lg:mx-0"
                src={activeImage.src}
                alt={`How it works visualization step ${activeIndex + 1}`}
              />
            );
          })()}

          <div className="w-full lg:w-[40%] h-full flex flex-col">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mb-8 sm:mb-10 lg:mb-12"
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl xl:text-5xl text-text-primary font-normal leading-tight">
                How it{' '}
                <span className="italic font-normal font-nyght-serif-italic">
                  works
                </span>
              </h2>
              <p className="text-text-muted font-normal mt-2 text-sm sm:text-base">
                No more endless scrolling
                <span className="text-text-primary">
                  {' '}
                  — just results that matter.
                </span>
              </p>
            </motion.div>

            <div className="flex-1 flex flex-col justify-between py-8 sm:py-10 lg:py-12">
              {steps.map((step, index) => {
                const stepSize = 1 / steps.length;
                const start = index * stepSize;
                const local = Math.max(
                  0,
                  Math.min(1, (scrollProgress - start) / stepSize)
                );
                const lineColor = `rgba(0,0,0,${0.3 + 0.7 * local})`;
                const textColor = `rgba(0,0,0,${0.3 + 0.7 * local})`;

                return (
                  <div
                    key={step.number}
                    className="flex h-auto items-start lg:items-center"
                  >
                    <div className="flex flex-col font-nyght-serif-italic text-xl sm:text-2xl lg:text-[31px] text-text-primary mr-3 sm:mr-4 lg:mr-8">
                      <div
                        style={{
                          color: textColor,
                          transition: 'color 300ms ease-out',
                        }}
                      >
                        {step.number}
                      </div>
                      <div
                        className="w-[3px] sm:w-[4px] lg:w-[5px] mt-2 sm:mt-4 lg:mt-6"
                        style={{
                          height:
                            typeof window !== 'undefined'
                              ? window.innerWidth < 640
                                ? 80
                                : window.innerWidth < 1024
                                  ? 110
                                  : 142
                              : 110,
                          background: lineColor,
                          transition: 'background-color 300ms ease-out',
                        }}
                      />
                    </div>

                    <div className="flex items-start lg:items-end gap-3 sm:gap-4 lg:gap-[62px] text-base sm:text-lg md:text-xl lg:text-[31px]">
                      <div className="leading-tight flex justify-start">
                        {step.title && (
                          <span
                            style={{
                              color: textColor,
                              transition: 'color 300ms ease-out',
                            }}
                          >
                            {step.title}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HowItWorks;
