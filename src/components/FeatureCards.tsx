const features = [
  {
    title: 'Search anything',
    description: 'Find products with AI-local.',
    gradient: 'from-[#FF9D4D] via-[#FFB84D] to-[#FFC966]',
  },
  {
    title: 'Filter with ease',
    description: 'Navigate through everything at a glance - whatever you want.',
    gradient: 'from-[#E8B4FF] via-[#C5A3FF] to-[#A8C5FF]',
  },
  {
    title: 'Build galaxies',
    description: "Pin your stars on items plus brands whenever you'd like.",
    gradient: 'from-[#D4F5C8] via-[#FFE5B8] to-[#FFCFA8]',
  },
];

const FeatureCards = () => {
  return (
    <section className="py-12 lg:py-20 px-6">
      <div className="container mx-auto max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`relative h-56 lg:h-64 rounded-3xl bg-gradient-to-br ${feature.gradient} p-6 lg:p-8 flex flex-col justify-end overflow-hidden group cursor-pointer transition-transform hover:scale-[1.02]`}
            >
              <div className="relative z-10">
                <h3 className="text-2xl lg:text-3xl font-light text-black mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-black/70 font-light">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeatureCards;
