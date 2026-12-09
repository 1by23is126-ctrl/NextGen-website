import { useState } from "react";
import { Phone, Mail, MapPin, Instagram, Linkedin, MessageCircle, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { BUSINESS, whatsappUrl } from "@/data/business";
import { ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      message: form.message.trim(),
      source: "contact",
    };
    if (!payload.name || !payload.email || !payload.phone || !payload.message) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/leads", payload);
      setDone(true);
      toast.success("Thank you. We will be in touch within one working day.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not send. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field) => (e) => {
    if (done) setDone(false);
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  return (
    <div data-testid="contact-page" className="pt-20 md:pt-24">
      <PageMeta
        title="Contact"
        description="Reach NextGen Interiors in Indiranagar, Bengaluru to discuss residential or commercial interior architecture projects across India."
      />

      <section className="ngi-page-hero border-b border-[#D7C7AE] bg-[#FFFFFF]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Contact
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="Let’s" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">begin a conversation</em>.
          </h1>
          <p className="mt-6 max-w-2xl ngi-page-body">
            Write to us about an upcoming home, workplace, or hospitality project. A senior architect responds within one working day.
          </p>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        <FadeIn className="lg:col-span-7">
          <div className="border-t border-[#9A7438]/40 pt-8">
            <div className="ngi-page-label mb-8 text-[#7A5415]">Project Enquiry Form</div>
            <form onSubmit={onSubmit} className="space-y-8" data-testid="contact-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label htmlFor="contact-name" className="ngi-page-label block mb-2">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    required
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Ananya Deshmukh"
                    value={form.name}
                    onChange={updateField("name")}
                    data-testid="contact-name"
                    className="ngi-input"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="ngi-page-label block mb-2">
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@domain.com"
                    value={form.email}
                    onChange={updateField("email")}
                    data-testid="contact-email"
                    className="ngi-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-phone" className="ngi-page-label block mb-2">
                  Phone *
                </label>
                <input
                  id="contact-phone"
                  required
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98450 00000"
                  value={form.phone}
                  onChange={updateField("phone")}
                  data-testid="contact-phone"
                  className="ngi-input"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="ngi-page-label block mb-2">
                  Tell us about your project *
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  placeholder="City, approximate area (sq ft), timeline, or anything helpful to know…"
                  value={form.message}
                  onChange={updateField("message")}
                  data-testid="contact-message"
                  className="ngi-textarea"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  data-testid="contact-submit"
                  className="ngi-button-primary gap-3 disabled:opacity-50"
                >
                  <span>{loading ? "Sending…" : done ? "Sent ✓ Send Another" : "Send Message"}</span>
                  {!loading && !done && <ArrowUpRight size={15} />}
                </button>
                <span className="text-xs text-[#6E604F]">We respond within one working day.</span>
              </div>
            </form>
          </div>
        </FadeIn>

        <FadeIn className="lg:col-span-5 space-y-10" delay={0.1}>
          <div>
            <div className="ngi-overline mb-5">
              <span className="ngi-rule" />Direct Channels
            </div>
            <div className="space-y-4">
              <a
                href={`tel:${BUSINESS.phoneRaw}`}
                className="flex items-center gap-3 text-xl font-serif text-[#241E18] ngi-link-underline hover:text-[#7A5415]"
                data-testid="contact-phone-link"
              >
                <Phone size={16} className="text-[#7A5415] shrink-0" />
                <span>{BUSINESS.phone}</span>
              </a>
              <a
                href={`mailto:${BUSINESS.email}`}
                className="flex items-center gap-3 text-xl font-serif text-[#241E18] ngi-link-underline hover:text-[#7A5415]"
                data-testid="contact-email-link"
              >
                <Mail size={16} className="text-[#7A5415] shrink-0" />
                <span>{BUSINESS.email}</span>
              </a>
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-xl font-serif text-[#241E18] ngi-link-underline hover:text-[#7A5415]"
                data-testid="contact-whatsapp"
              >
                <MessageCircle size={16} className="text-[#7A5415] shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="border-t border-[#D7C7AE] pt-8">
            <div className="ngi-overline mb-4">
              <span className="ngi-rule" />Bengaluru Studio
            </div>
            <address className="not-italic text-base leading-relaxed text-[#241E18] flex items-start gap-3">
              <MapPin size={16} className="text-[#7A5415] mt-1 shrink-0" />
              <span>
                {BUSINESS.address.line1}
                <br />
                {BUSINESS.address.line2}
              </span>
            </address>
          </div>

          <div className="border-t border-[#D7C7AE] pt-8">
            <div className="ngi-overline mb-4">
              <span className="ngi-rule" />Studio Hours
            </div>
            <ul className="text-sm leading-loose text-[#5E4F3D]">
              <li>{BUSINESS.hours.weekdays}</li>
              <li>{BUSINESS.hours.saturday}</li>
              <li>{BUSINESS.hours.sunday}</li>
            </ul>
          </div>

          <div className="border-t border-[#D7C7AE] pt-8">
            <div className="ngi-overline mb-4">
              <span className="ngi-rule" />Social
            </div>
            <div className="flex gap-3">
              <a
                href={BUSINESS.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-white text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
              >
                <Instagram size={18} />
              </a>
              <a
                href={BUSINESS.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#D7C7AE] bg-white text-[#241E18] transition-colors duration-300 hover:border-[#7A5415] hover:text-[#7A5415]"
              >
                <Linkedin size={18} />
              </a>
            </div>
          </div>
        </FadeIn>
      </section>

      <section className="ngi-container pb-24 md:pb-32">
        <FadeIn>
          <div className="aspect-[21/9] min-h-[280px] border border-[#D7C7AE] rounded-[2px] overflow-hidden bg-[#EFE6D6]">
            <iframe
              title="NextGen Interiors Studio Location in Indiranagar, Bengaluru"
              src={BUSINESS.mapEmbed}
              width="100%"
              height="100%"
              style={{ border: 0, filter: "grayscale(1) contrast(0.95)" }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </FadeIn>
      </section>
    </div>
  );
}
