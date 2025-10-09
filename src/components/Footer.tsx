import Image from 'next/image';
import footer from '@/assets/footer.png';
const Footer = () => {
  return (
    <footer className="flex pr-[50px] items-center gap-[50px] relative justify-between font-inter-tight text-nowrap bg-">
      <div>
        <Image src={footer} alt="" className="bottom-0 absolute max-w-[60%]" />
      </div>
      <div className="flex flex-col  text-[14px] justify-between items-start gap-[119px] mt-[96px]">
        <div className="text-[#191919]">
          Socials
          <div className="mt-[15px] text-[#19191980]">
            <p>Instagram</p>
            <p>Threads</p>
            <p>X</p>
            <p>LinkedIn</p>
          </div>
        </div>
        <div className="flex items-center text-[#19191980] justify-between gap-[58px] mb-[50px]">
          <p>Terms & Conditions Policy</p>
          <p>Cookies Policy</p>
          <p>Privacy Policy</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
