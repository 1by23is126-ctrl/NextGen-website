import { useState } from "react";
import { Phone, Mail, MapPin, Instagram, Linkedin, MessageCircle, ArrowUpRight, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { BUSINESS, whatsappUrl } from "@/data/business";
import { ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateFields(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.name = "Please enter your full name.";
  }
  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "Please enter a valid email address (e.g. name@domain.com).";
  }
  const digits = phone.replace(/[^0-9]/g, "");
  if (!phone) {
    errors.phone = "Please enter a contact phone number.";
  } else if (digits.length < 7) {
    errors.phone = "Please enter a valid phone number with country or city code.";
  }
  if (message.length < 10) {
    errors.message = "Please share a brief note on your city, scope, or timeline.";
  }

  return errors;
}

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${BUSINESS.address.line1}, ${BUSINESS.address.line2}`,
  )}`;

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const errors = validateFields(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error("Please review the highlighted fields.");
      const firstKey = Object.keys(errors)[0];
      const firstEl = document.getElementById(`contact-${firstKey}`);
      if (firstEl) firstEl.focus();
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      message: form.message.trim(),
      source: "contact",
    };

    setLoading(true);
    try {
      await api.post("/leads", payload);
      setDone(true);
      setFieldErrors({});
      toast.success("Thank you. We will be in touch within one working day.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || "Could not send right now. Please try again or reach us directly via phone or email.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field) => (e) => {
    if (done) setDone(false);
    if (submitError) setSubmitError("");
    const nextVal = e.target.value;
    setForm((prev) => ({ ...prev, [field]: nextVal }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  return (
    <div data-testid="contact-page" className="ngi-page-shell bg-[#FCFBF8] text-[#241E18]">
      <PageMeta
        title="Contact"
        description="Reach NextGen Interiors in Indiranagar, Bengaluru to discuss residential or commercial interior architecture projects across India."
      />

      {/* Editorial Correspondence Opening */}
      <section className="border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <div className="ngi-container pt-12 pb-14 md:pt-18 md:pb-20 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <FadeIn className="lg:col-span-7">
            <div className="ngi-overline mb-6 text-[#735929]">
              <ArchitecturalRule immediate />Contact
            </div>
            <h1 className="ngi-page-title max-w-4xl text-[#10100F]">
              <RevealText text="Let’s" immediate delay={0.08} />{" "}
              <em className="text-[#735929]">begin a conversation</em>.
            </h1>
          </FadeIn>
          <FadeIn className="lg:col-span-5" delay={0.14}>
            <p className="ngi-page-body">
              Write to us about an upcoming home, workplace, or hospitality project. A senior architect responds within one working day.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Main Enquiry Form + Studio Directory */}
      <section className="ngi-container py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
        <FadeIn className="lg:col-span-7">
          <div className="border-t border-[#8C713B]/45 pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
              <div className="ngi-meta text-[#735929]">Project Enquiry Form</div>
              <span className="text-xs text-[#6E604F]">Fields marked * are required</span>
            </div>

            {done && (
              <div
                role="status"
                aria-live="polite"
                data-testid="contact-success-banner"
                className="mb-8 border-l-2 border-[#735929] bg-[#E8E2D5]/70 px-5 py-4 flex items-start gap-3 text-[#10100F]"
              >
                <CheckCircle2 size={18} className="text-[#735929] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Enquiry received.</p>
                  <p className="text-sm text-[#5E4F3D] mt-0.5">
                    Thank you for writing in. A senior architect from our Bengaluru studio will respond within one working day.
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                data-testid="contact-error-banner"
                className="mb-8 border-l-2 border-[#991B1B] bg-[#FEF2F2] px-5 py-4 flex items-start gap-3 text-[#7F1D1D]"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Unable to send message</p>
                  <p className="text-sm mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="space-y-8" data-testid="contact-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label htmlFor="contact-name" className="ngi-page-label block mb-2 text-[#5E4F3D]">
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
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
                    data-testid="contact-name"
                    className={`ngi-input ${fieldErrors.name ? "border-[#991B1B]" : ""}`}
                  />
                  {fieldErrors.name && (
                    <p id="contact-name-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-email" className="ngi-page-label block mb-2 text-[#5E4F3D]">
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
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
                    data-testid="contact-email"
                    className={`ngi-input ${fieldErrors.email ? "border-[#991B1B]" : ""}`}
                  />
                  {fieldErrors.email && (
                    <p id="contact-email-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="contact-phone" className="ngi-page-label block mb-2 text-[#5E4F3D]">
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
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "contact-phone-error" : undefined}
                  data-testid="contact-phone"
                  className={`ngi-input ${fieldErrors.phone ? "border-[#991B1B]" : ""}`}
                />
                {fieldErrors.phone && (
                  <p id="contact-phone-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-message" className="ngi-page-label block mb-2 text-[#5E4F3D]">
                  Tell us about your project *
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  placeholder="City, approximate area (sq ft), timeline, or anything helpful to know…"
                  value={form.message}
                  onChange={updateField("message")}
                  aria-invalid={Boolean(fieldErrors.message)}
                  aria-describedby={fieldErrors.message ? "contact-message-error" : undefined}
                  data-testid="contact-message"
                  className={`ngi-textarea ${fieldErrors.message ? "border-[#991B1B]" : ""}`}
                />
                {fieldErrors.message && (
                  <p id="contact-message-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                    {fieldErrors.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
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

        <FadeIn className="lg:col-span-4 lg:col-start-9 space-y-10" delay={0.1}>
          <div className="border-t border-[#8C713B]/45 pt-8">
            <div className="ngi-overline mb-5 text-[#735929]">
              <ArchitecturalRule />Direct Channels
            </div>
            <div className="space-y-3">
              <a
                href={`tel:${BUSINESS.phoneRaw}`}
                className="group flex items-center gap-3 min-h-[44px] text-xl font-serif text-[#10100F] hover:text-[#735929] transition-colors"
                data-testid="contact-phone-link"
              >
                <Phone size={16} className="text-[#735929] shrink-0" aria-hidden="true" />
                <span className="ngi-link-underline">{BUSINESS.phone}</span>
              </a>
              <a
                href={`mailto:${BUSINESS.email}`}
                className="group flex items-center gap-3 min-h-[44px] text-xl font-serif text-[#10100F] hover:text-[#735929] transition-colors break-all"
                data-testid="contact-email-link"
              >
                <Mail size={16} className="text-[#735929] shrink-0" aria-hidden="true" />
                <span className="ngi-link-underline">{BUSINESS.email}</span>
              </a>
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 min-h-[44px] text-xl font-serif text-[#10100F] hover:text-[#735929] transition-colors"
                data-testid="contact-whatsapp"
              >
                <MessageCircle size={16} className="text-[#735929] shrink-0" aria-hidden="true" />
                <span className="ngi-link-underline">Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="border-t border-[#8C713B]/30 pt-8">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Bengaluru Studio
            </div>
            <address className="not-italic text-base leading-relaxed text-[#241E18] flex items-start gap-3">
              <MapPin size={16} className="text-[#735929] mt-1 shrink-0" aria-hidden="true" />
              <span>
                {BUSINESS.address.line1}
                <br />
                {BUSINESS.address.line2}
              </span>
            </address>
          </div>

          <div className="border-t border-[#8C713B]/30 pt-8">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Studio Hours
            </div>
            <ul className="text-sm leading-loose text-[#5E4F3D]">
              <li>{BUSINESS.hours.weekdays}</li>
              <li>{BUSINESS.hours.saturday}</li>
              <li>{BUSINESS.hours.sunday}</li>
            </ul>
          </div>

          <div className="border-t border-[#8C713B]/30 pt-8">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Social
            </div>
            <div className="flex gap-3">
              <a
                href={BUSINESS.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-11 w-11 items-center justify-center border border-[#8C713B]/35 bg-[#FFFFFF] text-[#10100F] transition-colors duration-300 hover:border-[#735929] hover:text-[#735929]"
              >
                <Instagram size={18} />
              </a>
              <a
                href={BUSINESS.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-11 w-11 items-center justify-center border border-[#8C713B]/35 bg-[#FFFFFF] text-[#10100F] transition-colors duration-300 hover:border-[#735929] hover:text-[#735929]"
              >
                <Linkedin size={18} />
              </a>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* Indiranagar Studio Location Map */}
      <section className="bg-[#E8E2D5]/70 border-t border-[#8C713B]/25">
        <div className="ngi-container py-16 md:py-24">
          <FadeIn>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <div className="ngi-overline mb-2 text-[#735929]">
                  <ArchitecturalRule />Visit the Studio
                </div>
                <p className="text-sm text-[#5E4F3D]">
                  {BUSINESS.address.line1}, {BUSINESS.address.line2}
                </p>
              </div>
              <a
                href={mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.22em] text-[#10100F] hover:text-[#735929] ngi-link-underline"
              >
                <span>Open in Google Maps</span>
                <ArrowUpRight size={14} className="text-[#735929]" />
              </a>
            </div>
            <div className="aspect-[21/9] min-h-[280px] border border-[#8C713B]/30 overflow-hidden bg-[#EFE6D6]">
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
        </div>
      </section>
    </div>
  );
}
