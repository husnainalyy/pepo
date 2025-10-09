import feat1 from '@/assets/feat1.png';
import feat2 from '@/assets/feat2.png';
import feat3 from '@/assets/feat3.png';

const features = [
  {
    title: 'Search anything',
    description: 'Visualize products all in once',
    image: feat1,
  },
  {
    title: 'Filter with ease',
    description:
      'Find discounted items, everything that is blue, or plastic - whatever you want',
    image: feat2,
  },
  {
    title: 'Build galaxies',
    description: 'Build your spiral of favourite items and save them for later',
    image: feat3,
  },
];

const FeatureCards = () => {
  const imgUrl = (img: unknown) =>
    img && typeof img === 'object' && 'src' in (img as Record<string, unknown>)
      ? (img as { src: string }).src
      : String(img ?? '');

  return (
    <section className="py-[100px] font-normal font-inter-tight lg:py-20 px-[50px]">
      <div className="container mx-auto max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_3fr_2fr] gap-[10px]">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`relative h-72 rounded-3xl p-[25px] flex flex-col justify-end overflow-hidden group cursor-pointer transition-transform hover:scale-[1.02] ${index === 0 ? 'bg-cover' : ''} bg-center`}
              style={{
                backgroundImage: `url(${imgUrl(feature.image)})`,
              }}
            >
              {/* subtle overlay for text readability */}
              <div className="absolute inset-0 transition-colors bg-black/10 group-hover:bg-black/12" />
              <div className="relative z-10">
                <h3 className="text-2xl lg:text-3xl font-normal text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-white/80 font-normal">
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
