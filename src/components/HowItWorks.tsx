import Image from 'next/image';
import productHoodie from '@/assets/product-blue-hoodie.jpg';
import productPants from '@/assets/product-pants.jpg';
import productJacket from '@/assets/product-jacket.jpg';
import productSweatshirt from '@/assets/product-sweatshirt.jpg';
import productSweater from '@/assets/product-sweater.jpg';
import productShoes from '@/assets/product-shoes.jpg';

const steps = [
  {
    number: '01',
    title: 'Search anything and get as descriptive as possible',
  },
  {
    number: '02',
    title:
      'Visualize hundreds of products across various stores just like you do in a mall.',
  },
  {
    number: '03',
    title: 'See what other people are searching and find the hottest trends.',
  },
];

const products = [
  { image: productHoodie, price: '$50', store: 'hm.com' },
  { image: productPants, price: '$35', store: 'hm.com' },
  { image: productJacket, price: '$80', store: 'hm.com' },
  { image: productSweatshirt, price: '$45', store: 'hm.com' },
  { image: productSweater, price: '$55', store: 'hm.com' },
  { image: productShoes, price: '$90', store: 'hm.com' },
];

const HowItWorks = () => {
  return (
    <section className="py-12 lg:py-20 px-6">
      <div className="container mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Product grid visualization */}
          <div className="relative bg-white rounded-3xl shadow-xl p-6 lg:p-8 overflow-hidden">
            <div className="grid grid-cols-3 gap-3 lg:gap-4">
              {products.map((product, index) => (
                <div
                  key={index}
                  className="relative bg-gray-50 rounded-xl overflow-hidden animate-fade-in-up group cursor-pointer"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="aspect-[3/4] relative">
                    <Image
                      src={product.image}
                      alt="Product"
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 8rem, 6rem"
                    />
                  </div>
                  <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                    <p className="text-xs font-medium text-black">
                      {product.price}
                    </p>
                    <p className="text-[10px] text-black/60">{product.store}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-8 lg:space-y-12">
            <div>
              <h2 className="text-3xl lg:text-4xl xl:text-5xl font-light leading-tight mb-4">
                How it <span className="italic font-light">works</span>
              </h2>
              <p className="text-foreground/60 font-light">
                No more scattered browsing – just results that matter.
              </p>
            </div>

            <div className="space-y-6 lg:space-y-8">
              {steps.map((step) => (
                <div key={step.number} className="flex gap-4 lg:gap-6">
                  <div className="text-2xl lg:text-3xl font-light text-foreground/20 flex-shrink-0">
                    {step.number}
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="text-base lg:text-lg font-light">
                      {step.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
