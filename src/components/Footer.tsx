const Footer = () => {
  const links = {
    Social: ['Instagram', 'Threads', 'LinkedIn'],
    Delightful: ['We imagine', 'We innovate'],
  };

  return (
    <footer className="py-16 lg:py-20 px-6 border-t border-border/50">
      <div className="container mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          {/* Logo */}
          <div>
            <h3 className="text-5xl lg:text-6xl xl:text-7xl font-light">
              Pepo
            </h3>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-8 lg:gap-12">
            {Object.entries(links).map(([category, items]) => (
              <div key={category}>
                <h4 className="font-normal mb-3 lg:mb-4 text-sm">{category}</h4>
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li key={item}>
                      <a
                        href="#"
                        className="text-sm text-foreground/60 hover:text-foreground transition-colors font-light"
                      >
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Legal */}
          <div className="space-y-2">
            <a
              href="#"
              className="block text-sm text-foreground/60 hover:text-foreground transition-colors font-light"
            >
              Terms & Conditions Policy
            </a>
            <a
              href="#"
              className="block text-sm text-foreground/60 hover:text-foreground transition-colors font-light"
            >
              Cookies Policy
            </a>
            <a
              href="#"
              className="block text-sm text-foreground/60 hover:text-foreground transition-colors font-light"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
