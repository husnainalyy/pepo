import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const ShopSmarter = () => {
  return (
    <section className="py-12 lg:py-20 px-6">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
          <div className="flex-1 space-y-4 lg:space-y-6 text-center lg:text-left">
            <h2 className="text-3xl lg:text-4xl xl:text-5xl font-light leading-tight">
              Shop <span className="italic font-light">smarter</span>, not
              harder
            </h2>
            <p className="text-base lg:text-lg text-foreground/60 font-light">
              No more scattered browsing – just results that matter.
            </p>
            <Button className="rounded-full bg-[#F5A623] hover:bg-[#F5A623]/90 text-black font-normal px-6 py-3 h-auto text-sm">
              Create your own galaxy
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-400 border-2 border-background" />
              <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-gradient-to-br from-pink-400 to-orange-400 border-2 border-background" />
              <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-gradient-to-br from-green-400 to-blue-400 border-2 border-background" />
            </div>
            <div className="ml-2">
              <p className="text-sm font-normal">1.6K+</p>
              <p className="text-xs text-foreground/60 font-light">
                active users
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShopSmarter;
