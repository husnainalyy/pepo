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

  const activeIndex = Math.min(
    steps.length - 1,
    Math.floor(scrollProgress * steps.length)
  );
  const activeStep = steps[activeIndex];

  return (
    <div
      ref={containerRef}
      className="relative p-0 sm:p-8 lg:p-24 -mt-8 sm:mt-0"
      style={{ height: '400vh' }}
    >
      <div className="lg:my-16 lg:mt-48 sticky top-0 h-screen flex items-center">
        <section className="w-full px-4 sm:px-4 md:px-8 lg:px-[50px] font-inter-tight">
          {/* Mobile Layout - One step at a time */}
          <div className="lg:hidden flex flex-col gap-2">
            {/* Header for mobile */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h2 className="text-2xl sm:text-3xl text-text-primary font-normal leading-tight">
                How it{' '}
                <span className="italic font-normal font-nyght-serif-italic">
                  works
                </span>
              </h2>
              <p className="text-text-muted font-normal mt-1 text-sm sm:text-base">
                No more endless scrolling
                <span className="text-text-primary">
                  {' '}
                  — just results that matter.
                </span>
              </p>
            </motion.div>

            {/* Active Step */}
            <div className="flex items-start gap-3">
              {/* Left: Number and Line */}
              <div className="flex flex-col items-center">
                <motion.div
                  key={activeStep.number}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="font-nyght-serif-italic text-2xl text-text-primary"
                >
                  {activeStep.number}
                </motion.div>
                <div
                  className="w-[3px] mt-2"
                  style={{
                    height: 200,
                    background: 'rgba(0,0,0,0.8)',
                  }}
                />
              </div>

              {/* Right: Image and Description */}
              <div className="flex-1 flex flex-col gap-2">
                <motion.img
                  key={activeStep.image.src}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="w-full object-contain rounded-lg"
                  src={activeStep.image.src}
                  alt={`How it works visualization step ${activeIndex + 1}`}
                />
                <motion.p
                  key={activeStep.title}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="text-base sm:text-lg text-text-primary leading-tight"
                >
                  {activeStep.title}
                </motion.p>
              </div>
            </div>
          </div>

          {/* Desktop Layout - Original design */}
          <div className="hidden lg:flex flex-row justify-between items-center gap-12">
            <motion.img
              key={activeStep.image.src}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="w-[50%] object-contain rounded-lg"
              src={activeStep.image.src}
              alt={`How it works visualization step ${activeIndex + 1}`}
            />

            <div className="w-[40%] h-full flex flex-col">
              {/* Header for Desktop */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="mb-8 lg:mb-12"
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

              <div className="flex-1 flex flex-col justify-between py-12">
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
                    <div key={step.number} className="flex h-auto items-center">
                      <div className="flex flex-col font-nyght-serif-italic text-[31px] text-text-primary mr-8">
                        <div
                          style={{
                            color: textColor,
                            transition: 'color 300ms ease-out',
                          }}
                        >
                          {step.number}
                        </div>
                        <div
                          className="w-[5px] mt-6"
                          style={{
                            height: 142,
                            background: lineColor,
                            transition: 'background-color 300ms ease-out',
                          }}
                        />
                      </div>

                      <div className="flex items-end gap-[62px] text-[31px]">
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
          </div>
        </section>
      </div>
    </div>
  );
};

export default HowItWorks;
