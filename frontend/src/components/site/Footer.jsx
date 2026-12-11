import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Instagram, Linkedin, ArrowUpRight } from "lucide-react";
import { BUSINESS } from "@/data/business";
import { BrandMark, FadeIn } from "@/components/site/Motion";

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
          <Link to="/" className="inline-flex items-center gap-3 mb-8 group">
            <span className="transition-transform duration-500 group-hover:rotate-45">
              <BrandMark size={16} />
            </span>
            <span className="font-serif text-2xl tracking-tight text-[#241E18]">
              NextGen <span className="italic text-[#7A5415]">Interiors</span>
            </span>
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
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#9A7438] mb-6">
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
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#9A7438] mb-6">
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
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#9A7438] mb-6">
            Bengaluru Studio
          </div>
          <address className="not-italic text-[#5E4F3D] text-sm leading-relaxed mb-6">
            {BUSINESS.address.line1}<br />
            {BUSINESS.address.line2}
          </address>
          <a href={`tel:${BUSINESS.phoneRaw}`} className="block text-sm text-[#241E18] font-medium ngi-link-underline mb-2 hover:text-[#7A5415]">
            {BUSINESS.phone}
          </a>
          <a href={`mailto:${BUSINESS.email}`} className="block text-sm text-[#241E18] font-medium ngi-link-underline hover:text-[#7A5415]">
            {BUSINESS.email}
          </a>
          <div className="flex items-center gap-3 mt-7">
            <a
              href={BUSINESS.social.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="magnetic inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-[#FCFBF8] text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
            >
              <Instagram size={17} />
            </a>
            <a
              href={BUSINESS.social.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="magnetic inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-[#FCFBF8] text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
            >
              <Linkedin size={17} />
            </a>
          </div>
        </div>
      </div>

      {/* Monumental Architectural Wordmark Sign-Off in Warm Taupe/Gold */}
      <div className="ngi-container pt-6 pb-8 border-t border-[#D7C7AE] select-none" aria-hidden="true">
        <div className="font-serif font-light tracking-[-0.04em] leading-[0.86] text-[clamp(3.4rem,13vw,11.5rem)] text-[#9A7438]/20 text-center whitespace-nowrap">
          NEXTGEN INTERIORS
        </div>
      </div>

      <div className="border-t border-[#D7C7AE] bg-[#F5EFE6]">
        <div className="ngi-container py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] tracking-[0.2em] uppercase text-[#6E604F]">
          <span>&copy; {new Date().getFullYear()} NextGen Interiors LLP</span>
          <BengaluruClock />
        </div>
      </div>
    </footer>
  );
});

export default Footer;
