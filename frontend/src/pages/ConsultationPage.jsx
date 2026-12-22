import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { whatsappUrl } from "@/data/business";
import { ArchitecturalRule, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

const STEPS = [
  {
    key: "project_type",
    title: "What kind of space?",
    subtitle: "Step one · Shape of the brief",
    options: ["Residence", "Apartment", "Villa", "Office", "Hospitality", "Other"],
  },
  {
    key: "budget",
    title: "Approximate budget",
    subtitle: "Step two · So we can advise honestly",
    options: ["₹ Under 25L", "₹ 25L – 60L", "₹ 60L – 1.2 Cr", "₹ 1.2 Cr – 3 Cr", "₹ 3 Cr +"],
  },
  {
    key: "timeline",
    title: "When would you like to begin?",
    subtitle: "Step three · Project schedule",
    options: ["Within 1 month", "1 – 3 months", "3 – 6 months", "Just exploring"],
  },
  {
    key: "location",
    title: "Where is the project?",
    subtitle: "Step four · We work pan-India",
    options: ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune", "Chennai", "Other"],
  },
];

const INITIAL_DATA = {
  project_type: "",
  budget: "",
  timeline: "",
  location: "",
  preferred_date: "",
  name: "",
  email: "",
  phone: "",
  message: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContactStep(values) {
  const errors = {};
  if (values.name.trim().length < 2) {
    errors.name = "Please enter your full name.";
  }
  const digits = values.phone.replace(/[^0-9]/g, "");
  if (!values.phone.trim()) {
    errors.phone = "Please enter a contact phone number.";
  } else if (digits.length < 7) {
    errors.phone = "Please enter a valid phone number.";
  }
  const email = values.email.trim();
  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "Please enter a valid email address (e.g. name@domain.com).";
  }
  return errors;
}

export default function ConsultationPage() {
  const [searchParams] = useSearchParams();
  const serviceParam = searchParams.get("service") || "";
  const [step, setStep] = useState(0);
  const [data, setData] = useState(() => ({
    ...INITIAL_DATA,
    message: serviceParam ? `Interested in ${serviceParam}.` : "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const advanceTimer = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const whatsappBrief = useMemo(() => {
    const parts = [
      data.project_type && `Space: ${data.project_type}`,
      data.budget && `Budget: ${data.budget}`,
      data.timeline && `Timeline: ${data.timeline}`,
      data.location && `Location: ${data.location}`,
      serviceParam && `Discipline: ${serviceParam}`,
    ].filter(Boolean);
    return parts.length
      ? `Hello NextGen Interiors, I'd like to schedule a consultation (${parts.join(" | ")}).`
      : undefined;
  }, [data.project_type, data.budget, data.timeline, data.location, serviceParam]);

  useEffect(() => {
    return () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    };
  }, []);

  const totalSteps = STEPS.length + 1;
  const progress = ((step + 1) / totalSteps) * 100;

  const select = (key, value) => {
    setData((d) => ({ ...d, [key]: value }));
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      setStep((s) => Math.min(STEPS.length, s + 1));
    }, 140);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const errors = validateContactStep(data);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error("Please review the highlighted fields.");
      const firstKey = Object.keys(errors)[0];
      const firstEl = document.getElementById(`consult-${firstKey}`);
      if (firstEl) firstEl.focus();
      return;
    }

    const payload = {
      ...data,
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      message: data.message.trim(),
      source: "consultation",
    };

    setLoading(true);
    try {
      await api.post("/leads", payload);
      setDone(true);
      setFieldErrors({});
      toast.success("Booked. We will be in touch within a working day.");
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || "Could not submit right now. Please try again or reach us via phone or WhatsApp.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field) => (e) => {
    if (submitError) setSubmitError("");
    const val = e.target.value;
    setData((prev) => ({ ...prev, [field]: val }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const summaryItems = STEPS.map((s, idx) => ({
    idx,
    label: s.key.replace("_", " "),
    value: data[s.key],
  })).filter((item) => item.value);

  return (
    <div data-testid="consultation-page" className="min-h-screen pt-28 md:pt-32 pb-24 bg-[#FCFBF8]">
      <PageMeta
        title="Book a Consultation"
        description="Schedule a complimentary ninety-minute studio or on-site consultation with a senior architect at NextGen Interiors."
      />

      <section className="ngi-container pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <aside className="lg:col-span-4">
            <div className="ngi-overline mb-6">
              <ArchitecturalRule immediate />Book a Consultation
            </div>
            <h1 className="ngi-section-heading max-w-sm">
              <RevealText text="Ninety minutes." immediate delay={0.08} />{" "}
              <em className="text-[#7A5415]">Honest, unrushed.</em>
            </h1>
            <p className="mt-6 ngi-page-body max-w-sm">
              No deck, no sales. A conversation between the architects who will design your space and the people who will inhabit it.
            </p>
            <div className="mt-10 pt-8 border-t border-[#D7C7AE] space-y-3.5 text-sm text-[#241E18]">
              <div className="flex items-center gap-3">
                <Check size={15} className="text-[#7A5415] shrink-0" />
                <span>First ninety-minute session is complimentary</span>
              </div>
              <div className="flex items-center gap-3">
                <Check size={15} className="text-[#7A5415] shrink-0" />
                <span>Senior architect in the room</span>
              </div>
              <div className="flex items-center gap-3">
                <Check size={15} className="text-[#7A5415] shrink-0" />
                <span>No obligation to proceed</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#D7C7AE]">
              <div className="ngi-page-label mb-3">Prefer direct chat?</div>
              <a
                href={whatsappUrl(whatsappBrief)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 min-h-[44px] text-sm font-medium text-[#241E18] hover:text-[#735929] transition-colors"
              >
                <MessageCircle size={15} className="text-[#735929] shrink-0" aria-hidden="true" />
                <span className="ngi-link-underline">Share this brief on WhatsApp &rarr;</span>
              </a>
            </div>
          </aside>

          <div className="lg:col-span-7 lg:col-start-6 min-h-[480px] flex flex-col ngi-card p-7 sm:p-10 md:p-12">
            {!done && (
              <div className="mb-10">
                <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.22em] uppercase text-[#5E4F3D] mb-3">
                  <span>
                    Step {Math.min(step + 1, totalSteps)} of {totalSteps}
                  </span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Consultation brief progress"
                  aria-valuemin={1}
                  aria-valuemax={totalSteps}
                  aria-valuenow={Math.min(step + 1, totalSteps)}
                  className="h-[2px] bg-[#EFE6D6] relative overflow-hidden"
                >
                  <m.div
                    className="absolute left-0 top-0 h-full w-full bg-[#7A5415] origin-left"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: progress / 100 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              {!done && step < STEPS.length && (
                <m.div
                  key={`step-${step}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                  transition={{ duration: 0.18 }}
                  className="flex-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="ngi-page-label text-[#7A5415]">{STEPS[step].subtitle}</div>
                    <h2 className="ngi-section-heading mt-3 mb-8">{STEPS[step].title}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {STEPS[step].options.map((opt) => {
                        const selected = data[STEPS[step].key] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => select(STEPS[step].key, opt)}
                            data-testid={`consult-option-${STEPS[step].key}-${opt}`}
                            aria-pressed={selected}
                            className={`text-left border rounded-[2px] px-6 py-5 transition-all duration-200 ${
                              selected
                                ? "bg-[#7A5415] text-white border-[#7A5415]"
                                : "bg-[#FCFBF8] border-[#D7C7AE] text-[#241E18] hover:border-[#7A5415] hover:bg-[#EFE6D6]/60"
                            }`}
                          >
                            <span className="font-serif text-xl md:text-2xl">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-10 pt-6 border-t border-[#D7C7AE] flex items-center justify-between">
                    {step > 0 ? (
                      <button
                        type="button"
                        onClick={() => setStep((s) => s - 1)}
                        className="ngi-page-label min-h-[44px] inline-flex items-center hover:text-[#735929]"
                      >
                        &larr; Previous
                      </button>
                    ) : (
                      <span />
                    )}
                    {data[STEPS[step].key] && (
                      <button
                        type="button"
                        onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                        className="ngi-page-label min-h-[44px] inline-flex items-center text-[#735929] hover:text-[#241E18]"
                      >
                        Continue &rarr;
                      </button>
                    )}
                  </div>
                </m.div>
              )}

              {!done && step === STEPS.length && (
                <m.form
                  key="step-final"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  onSubmit={submit}
                  noValidate
                  className="flex-1"
                  data-testid="consult-final-form"
                >
                  <div className="ngi-page-label text-[#735929]">Last step · Tell us who to call</div>
                  <h2 className="ngi-section-heading mt-3 mb-6">Your details.</h2>

                  {submitError && (
                    <div
                      role="alert"
                      data-testid="consult-error-banner"
                      className="mb-6 border-l-2 border-[#991B1B] bg-[#FEF2F2] px-4 py-3 text-sm text-[#7F1D1D]"
                    >
                      {submitError}
                    </div>
                  )}

                  {summaryItems.length > 0 && (
                    <div className="mb-8 flex flex-wrap gap-2">
                      {summaryItems.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => setStep(item.idx)}
                          title="Click to edit selection"
                          className="text-[10px] font-semibold tracking-[0.16em] uppercase border border-[#D7C7AE] bg-[#EFE6D6]/70 px-3.5 min-h-[38px] inline-flex items-center rounded-[2px] text-[#241E18] hover:border-[#735929]"
                        >
                          {item.value}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <label htmlFor="consult-name" className="ngi-page-label block mb-2">
                        Full Name *
                      </label>
                      <input
                        id="consult-name"
                        required
                        type="text"
                        autoComplete="name"
                        value={data.name}
                        onChange={updateField("name")}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? "consult-name-error" : undefined}
                        data-testid="consult-name"
                        className={`ngi-input ${fieldErrors.name ? "border-[#991B1B]" : ""}`}
                      />
                      {fieldErrors.name && (
                        <p id="consult-name-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="consult-phone" className="ngi-page-label block mb-2">
                        Phone *
                      </label>
                      <input
                        id="consult-phone"
                        required
                        type="tel"
                        autoComplete="tel"
                        value={data.phone}
                        onChange={updateField("phone")}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? "consult-phone-error" : undefined}
                        data-testid="consult-phone"
                        className={`ngi-input ${fieldErrors.phone ? "border-[#991B1B]" : ""}`}
                      />
                      {fieldErrors.phone && (
                        <p id="consult-phone-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <label htmlFor="consult-email" className="ngi-page-label block mb-2">
                        Email *
                      </label>
                      <input
                        id="consult-email"
                        required
                        type="email"
                        autoComplete="email"
                        value={data.email}
                        onChange={updateField("email")}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? "consult-email-error" : undefined}
                        data-testid="consult-email"
                        className={`ngi-input ${fieldErrors.email ? "border-[#991B1B]" : ""}`}
                      />
                      {fieldErrors.email && (
                        <p id="consult-email-error" role="alert" className="mt-2 text-xs text-[#991B1B]">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="consult-date" className="ngi-page-label block mb-2">
                        Preferred Consultation Date
                      </label>
                      <input
                        id="consult-date"
                        type="date"
                        value={data.preferred_date}
                        onChange={updateField("preferred_date")}
                        data-testid="consult-date"
                        className="ngi-input"
                      />
                    </div>
                  </div>
                  <div className="mt-8">
                    <label htmlFor="consult-message" className="ngi-page-label block mb-2">
                      Anything we should know
                    </label>
                    <textarea
                      id="consult-message"
                      rows={3}
                      placeholder="Approximate area, floor plan status, or preferred meeting time…"
                      value={data.message}
                      onChange={updateField("message")}
                      data-testid="consult-message"
                      className="ngi-textarea"
                    />
                  </div>
                  <div className="mt-10 pt-6 border-t border-[#D7C7AE] flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="ngi-page-label min-h-[44px] inline-flex items-center text-[#5E4F3D] hover:text-[#735929]"
                    >
                      &larr; Previous
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      data-testid="consult-submit"
                      className="ngi-button-primary gap-3 disabled:opacity-50"
                    >
                      <span>{loading ? "Submitting…" : "Book Consultation"}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </m.form>
              )}

              {done && (
                <m.div
                  key="done"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="flex-1 flex flex-col items-start justify-center"
                  data-testid="consult-success"
                >
                  <div className="w-14 h-14 border border-[#7A5415] rounded-[2px] flex items-center justify-center mb-8">
                    <Check size={24} className="text-[#7A5415]" strokeWidth={1.5} />
                  </div>
                  <h2 className="ngi-section-heading leading-tight">
                    Thank you, {data.name?.split(" ")[0] || "friend"}.
                  </h2>
                  <p className="mt-5 ngi-page-body max-w-lg">
                    A senior architect from our studio will reach out within one working day to confirm your ninety-minute consultation.
                  </p>
                  <div className="mt-10 flex flex-wrap gap-4">
                    <Link to="/portfolio" className="ngi-button-primary gap-2">
                      <span>Explore Portfolio</span>
                      <ArrowUpRight size={14} />
                    </Link>
                    <Link to="/journal" className="ngi-button-secondary">
                      Read the Journal
                    </Link>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>
    </div>
  );
}
