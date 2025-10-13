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
  // currentStep was previously used for conditional rendering; we now use scrollProgress
  // to control visual state so currentStep is no longer needed.
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const scrollAreaHeight = window.innerHeight * 3; // 3 screens of scroll

      // Calculate which step should be active based on scroll position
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
      className="relative"
      style={{ height: '400vh' }} // Extra height for scroll
    >
      <div className="my-20 sticky top-0 h-screen flex items-center">
        <section className="w-full px-6 md:px-12 lg:px-[50px] flex flex-col lg:flex-row justify-between items-center font-inter-tight">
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
                className="w-full lg:w-[50%] object-cover rounded-lg"
                src={activeImage.src}
                alt={`How it works visualization step ${activeIndex + 1}`}
              />
            );
          })()}

          {/* Steps */}
          <div className="mt-12 lg:mt-6 w-full lg:w-[40%]">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mb-16"
            >
              <h2 className="text-3xl lg:text-4xl xl:text-5xl text-text-primary font-normal leading-tight">
                How it{' '}
                <span className="italic font-normal font-nyght-serif-italic">
                  works
                </span>
              </h2>
              <p className="text-text-muted font-normal mt-2">
                No more scattered browsing
                <span className="text-text-primary">
                  – just results that matter.
                </span>
              </p>
            </motion.div>

            <div className="space-y-[52px]">
              {steps.map((step, index) => {
                // divide progress evenly across steps
                const stepSize = 1 / steps.length;
                const start = index * stepSize;
                const local = Math.max(
                  0,
                  Math.min(1, (scrollProgress - start) / stepSize)
                );
                // color from grey (0.3 alpha) to black (alpha 1)
                const lineColor = `rgba(0,0,0,${0.3 + 0.7 * local})`;
                const textColor = `rgba(0,0,0,${0.3 + 0.7 * local})`;

                return (
                  <div
                    key={step.number}
                    className="flex h-auto lg:h-[195px] items-start lg:items-center"
                  >
                    <div className="flex flex-col font-nyght-serif-italic text-[31px] text-text-primary mr-4 lg:mr-8">
                      <div
                        style={{
                          color: textColor,
                          transition: 'color 300ms ease-out',
                        }}
                      >
                        {step.number}
                      </div>
                      <div
                        className="w-[5px] mt-3 lg:mt-6"
                        style={{
                          height: 142,
                          background: lineColor,
                          transition: 'background-color 300ms ease-out',
                        }}
                      />
                    </div>

                    <div className="flex items-start lg:items-end gap-4 lg:gap-[62px] text-xl lg:text-[31px]">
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
