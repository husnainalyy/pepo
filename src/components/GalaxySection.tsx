import Image from 'next/image';
import productHoodie from '@/assets/product-blue-hoodie.jpg';
import productPants from '@/assets/product-pants.jpg';
import productJacket from '@/assets/product-jacket.jpg';
import productSweatshirt from '@/assets/product-sweatshirt.jpg';

const GalaxySection = () => {
  const products = [
    { image: productHoodie, delay: 0 },
    { image: productPants, delay: 0.2 },
    { image: productJacket, delay: 0.4 },
    { image: productSweatshirt, delay: 0.6 },
  ];

  return (
    <section className="relative py-24 lg:py-32 px-6 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 right-0 w-2/3 h-full bg-gradient-to-tl from-[#E8B4FF]/30 via-[#C5A3FF]/20 to-transparent blur-[120px]" />
      </div>

      <div className="container mx-auto max-w-4xl text-center relative z-10">
        <h2 className="text-4xl lg:text-6xl xl:text-7xl font-light leading-tight mb-12 lg:mb-16">
          Create a galaxy for
          <br />
          <span className="italic font-light">(any occasion)</span>
        </h2>

        {/* Floating galaxy preview */}
        <div className="relative h-48 lg:h-64 flex items-center justify-center">
          <div className="grid grid-cols-4 gap-3 lg:gap-4">
            {products.map((product, index) => (
              <div
                key={index}
                className="w-14 h-16 lg:w-20 lg:h-24 bg-white rounded-lg shadow-lg overflow-hidden animate-float opacity-70 relative"
                style={{
                  animationDelay: `${product.delay}s`,
                }}
              >
                <Image
                  src={product.image}
                  alt="Product"
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 5rem, 4rem"
                />
              </div>
            ))}
            {products.map((product, index) => (
              <div
                key={`dup-${index}`}
                className="w-14 h-16 lg:w-20 lg:h-24 bg-white rounded-lg shadow-lg overflow-hidden animate-float opacity-70 relative"
                style={{
                  animationDelay: `${product.delay + 0.8}s`,
                }}
              >
                <Image
                  src={product.image}
                  alt="Product"
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 5rem, 4rem"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default GalaxySection;
