import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Instagram, Linkedin, ArrowUpRight } from "lucide-react";
import { BUSINESS } from "@/data/business";
import BrandLogo from "@/components/site/BrandLogo";
import { FadeIn } from "@/components/site/Motion";

function BengaluruClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => {
      try {
        setTime(
          new Date().toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
        );
      } catch {
        setTime("");
      }
    };
    update();
    const id = window.setInterval(update, 30000);
    return () => window.clearInterval(id);
  }, []);

  if (!time) return null;
  return <span>Bengaluru IST &middot; {time}</span>;
}

const Footer = memo(function Footer() {
  return (
    <footer data-testid="site-footer" className="border-t border-[#D7C7AE] bg-[#EFE6D6] text-[#241E18] overflow-hidden">
      <div className="ngi-container pt-20 pb-14 lg:pt-28 lg:pb-16 grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-10">
        <FadeIn className="md:col-span-5">
          <Link
            to="/"
            aria-label="NextGen Interiors — Home"
            className="inline-flex items-center mb-9 group focus-visible:outline-none"
          >
            <BrandLogo
              variant="full"
              tone="light"
              loading="lazy"
              className="h-28 sm:h-32 md:h-36 lg:h-40 w-auto transition-opacity duration-300 group-hover:opacity-85"
            />
          </Link>
          <p className="font-serif text-3xl md:text-[2.25rem] font-light leading-[1.2] max-w-md text-[#241E18]">
            Quietly considered interior architecture for residences and workplaces across India.
          </p>
          <Link
            to="/consultation"
            data-testid="footer-book"
            className="magnetic ngi-button-primary mt-10 gap-3"
          >
            <span>Begin a Project</span>
            <ArrowUpRight size={14} />
          </Link>
        </FadeIn>

        <div className="md:col-span-2 md:col-start-7">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#735929] mb-6">
            Explore
          </div>
          <ul className="space-y-3 text-[#5E4F3D] text-sm">
            <li><Link to="/" className="ngi-link-underline hover:text-[#7A5415]">Home</Link></li>
            <li><Link to="/portfolio" className="ngi-link-underline hover:text-[#7A5415]">Work</Link></li>
            <li><Link to="/about" className="ngi-link-underline hover:text-[#7A5415]">Studio</Link></li>
            <li><Link to="/services" className="ngi-link-underline hover:text-[#7A5415]">Disciplines</Link></li>
            <li><Link to="/process" className="ngi-link-underline hover:text-[#7A5415]">Process</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#735929] mb-6">
            Archive
          </div>
          <ul className="space-y-3 text-[#5E4F3D] text-sm">
            <li><Link to="/journal" className="ngi-link-underline hover:text-[#7A5415]">Journal</Link></li>
            <li><Link to="/testimonials" className="ngi-link-underline hover:text-[#7A5415]">Client Stories</Link></li>
            <li><Link to="/faq" className="ngi-link-underline hover:text-[#7A5415]">FAQ</Link></li>
            <li><Link to="/contact" className="ngi-link-underline hover:text-[#7A5415]">Contact</Link></li>
            <li><Link to="/privacy" className="ngi-link-underline hover:text-[#7A5415]">Privacy</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#735929] mb-6">
            Bengaluru Studio
          </div>
          <address className="not-italic text-[#5E4F3D] text-sm leading-relaxed mb-6">
            {BUSINESS.address.line1}<br />
            {BUSINESS.address.line2}
          </address>
          <div className="space-y-2">
            <div>
              <a href={`tel:${BUSINESS.phoneRaw}`} className="inline-block text-sm text-[#241E18] font-medium ngi-link-underline hover:text-[#7A5415]">
                {BUSINESS.phone}
              </a>
            </div>
            <div>
              <a href={`mailto:${BUSINESS.email}`} className="inline-block text-sm text-[#241E18] font-medium ngi-link-underline hover:text-[#7A5415]">
                {BUSINESS.email}
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-7">
            <a
              href={BUSINESS.social.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="magnetic inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-[#FCFBF8] text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
            >
              <Instagram size={17} />
            </a>
            <a
              href={BUSINESS.social.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="magnetic inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-[#FCFBF8] text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
            >
              <Linkedin size={17} />
            </a>
          </div>
        </div>
      </div>

      {/* Monumental Architectural Wordmark Sign-Off in Warm Taupe/Gold */}
      <div className="ngi-container pt-6 pb-8 border-t border-[#D7C7AE] select-none" aria-hidden="true">
        <div className="font-serif font-light tracking-[-0.04em] leading-[0.88] text-[clamp(1.25rem,7.6vw,9.5rem)] text-[#8C713B]/25 text-center whitespace-nowrap">
          NEXTGEN INTERIORS
        </div>
      </div>

      <div className="border-t border-[#D7C7AE] bg-[#F5EFE6]">
        <div className="ngi-container py-5 pr-16 md:pr-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] tracking-[0.2em] uppercase text-[#6E604F]">
          <span>&copy; {new Date().getFullYear()} NextGen Interiors LLP</span>
          <BengaluruClock />
        </div>
      </div>
    </footer>
  );
});

export default Footer;
