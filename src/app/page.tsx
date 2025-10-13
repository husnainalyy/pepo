import Header from '@/components/Header';
import Hero from '@/components/Hero';
import ShopSmarter from '@/components/ShopSmarter';
import FeatureCards from '@/app/product-search/components/FeatureCards';
import HowItWorks from '@/components/HowItWorks';
import GalaxySection from '@/components/GalaxySection';
import Footer from '@/components/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col sp">
      <Header />
      <Hero />
      <ShopSmarter />
      <FeatureCards />
      <HowItWorks />
      <GalaxySection />
      <Footer />
    </div>
  );
};

export default Index;
