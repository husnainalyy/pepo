import Image from 'next/image';
import Link from 'next/link';

export default function TrendingPage() {
  return (
    <div className="min-h-screen bg-white relative">
      {/* Clickable Pepo Logo */}
      <Link
        href="/"
        className="absolute bg-white top-6 left-6 z-50 text-4xl font-inter text-black cursor-pointer"
      >
        Pepo
      </Link>

      {/* Create new universe button */}
      <Link
        href="/product-search"
        className="absolute top-6 right-6 z-50 px-4 sm:px-6 py-2 sm:py-3 bg-[#43D1F8] text-black rounded-full font-medium text-sm sm:text-base"
      >
        Create new universe
      </Link>

      {/* Desktop - Show Trending.png image */}
      <div className="hidden md:block">
        <Image
          src="/Trending.png"
          alt="Trending Products"
          width={1920}
          height={1080}
          className="w-full h-auto min-h-screen object-contain"
          priority
          sizes="100vw"
        />
      </div>

      {/* Mobile - Custom layout with background and 3 images */}
      <div className="md:hidden min-h-screen relative bg-white">
        {/* Background Image */}
        <div
          className="absolute inset-0  bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url(/background.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        {/* Main Content */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
          {/* Hero Text - Same styling as Hero component */}
          <h1 className="text-5xl sm:text-5xl text-[#191919] tracking-tight leading-tight mb-4">
            Look What is <br />
            <span className="font-nyght-serif-italic text-[#19191980] font-normal">
              &#40;trending&#41;
            </span>
          </h1>
        </div>

        {/* Only 3 Product Images - Left, Right, Bottom */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Image 1 - Left */}
          <div className="absolute top-24 -left-8  w-64 h-64">
            <Image src="/1.png" alt="Product 1" fill className="" />
          </div>

          {/* Image 2 - Right */}
          <div className="absolute top-1/2 -right-28  w-64 h-64">
            <Image src="/2.png" alt="Product 2" fill className="" />
          </div>

          {/* Image 3 - Bottom */}
          <div className="absolute bottom-4 -left-12  w-64 h-64">
            <Image src="/3.png" alt="Product 3" fill className="" />
          </div>
        </div>
      </div>
    </div>
  );
}
