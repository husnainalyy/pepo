import Image, { StaticImageData } from 'next/image';

interface FloatingCardProps {
  delay?: number;
  image: string | StaticImageData;
  width: string;
  height: string;
  position: {
    top?: string;
    left?: string;
    right?: string;
  };
}

const FloatingCard = ({
  delay = 0,
  image,
  position,
  width,
  height,
}: FloatingCardProps) => {
  return (
    <div
      className="absolute w-16 lg:w-20 h-20 lg:h-24 rounded-lg overflow-hidden animate-float-slow"
      style={{
        animationDelay: `${delay}s`,
        top: position.top,
        left: position.left,
        width: width,
        height: height,
        right: position.right,
      }}
    >
      <Image src={image} alt="Product" fill className="object-cover" sizes="" />
    </div>
  );
};

export default FloatingCard;
