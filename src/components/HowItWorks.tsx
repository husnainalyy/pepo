import Image from 'next/image';
import bg from '@/assets/bg.png';

const steps = [
  {
    number: '01',
    title: 'Search anything and get as descriptive as possible',
  },
  {
    number: '02',
    title: 'Visulaize hundreds of products across various ',
    subtitle: 'stores just like you do in a mall',
  },
  {
    number: '03',
    subtitle: 'See what other people are searching and find the hottest trends',
  },
];

const HowItWorks = () => {
  return (
    <section className="px-[50px] justify-between flex font-inter-tight">
      <Image className="w-[50%]" src={bg} alt="Product" />
      {/* Steps */}
      <div className="mt-6 w-[40%]">
        <div className=" mb-16">
          <h2 className="text-3xl lg:text-4xl xl:text-5xl text-[#191919] font-normal leading-tight">
            How it{' '}
            <span className="italic font-normal font-nyght-serif-italic">
              works
            </span>
          </h2>
          <p className="text-[#19191980] font-normal">
            No more scattered browsing
            <span className="text-[#191919]">– just results that matter.</span>
          </p>
        </div>

        <div className="space-y-[52px]">
          {steps.map((step) => (
            <div key={step.number} className="flex flex-col h-[195px]">
              <div
                className={`font-nyght-serif-italic text-[31px] ${
                  step.number === '03' ? 'text-[#1919194D]' : 'text-black'
                }`}
              >
                {step.number}
              </div>
              <div className="flex items-end gap-[62px] text-[31px]">
                <div
                  className={`w-[5px] ${step.number === '03' ? 'bg-[#1919194D]' : 'bg-black'} h-[142px]`}
                />
                <div>
                  {step.title}
                  {step.subtitle && (
                    <span className="text-[#1919194D]">{step.subtitle}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
