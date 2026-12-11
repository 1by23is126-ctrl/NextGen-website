import { FadeIn } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { BUSINESS } from "@/data/business";

export default function PrivacyPage() {
  return (
    <div data-testid="privacy-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta
        title="Privacy Policy"
        description="How NextGen Interiors LLP collects, uses, and protects your enquiry and project data."
      />

      <section className="ngi-page-hero max-w-3xl">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <span className="ngi-rule" />Privacy
          </div>
          <h1 className="ngi-page-title max-w-none">Privacy Policy</h1>
          <p className="mt-6 text-sm text-[#5E4F3D]">
            Last updated &middot; {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long" })}
          </p>

          <div className="mt-12 text-[#241E18] leading-relaxed space-y-6">
            <p>
              NextGen Interiors LLP ("we", "us", "our") respects your privacy. This policy describes what information we collect when you visit our website or engage our studio, and how we use it.
            </p>

            <h2 className="ngi-section-heading pt-6">What we collect</h2>
            <p>
              We collect the information you provide to us when you book a consultation, submit a contact form, or correspond with the studio. This typically includes your name, email address, phone number, and any project details you choose to share.
            </p>

            <h2 className="ngi-section-heading pt-4">How we use it</h2>
            <p>
              We use this information solely to respond to your enquiry, schedule a consultation, and — if we go on to work together — to deliver your project. We never sell or rent your information to third parties.
            </p>

            <h2 className="ngi-section-heading pt-4">Cookies &amp; local storage</h2>
            <p>
              Our website uses essential browser storage and HTTP-only authentication cookies solely to preserve session continuity and studio administration access. We do not deploy third-party advertising trackers.
            </p>

            <h2 className="ngi-section-heading pt-4">Retention</h2>
            <p>
              Enquiry data is retained for up to twenty-four months unless we go on to work together, in which case it forms part of your client record and is retained for the duration of our engagement plus seven years for statutory compliance.
            </p>

            <h2 className="ngi-section-heading pt-4">Your rights</h2>
            <p>
              You may request a copy of the personal data we hold on you, or request its deletion, by writing to{" "}
              <a href={`mailto:${BUSINESS.email}`} className="ngi-link-underline text-[#7A5415]">
                {BUSINESS.email}
              </a>
              .
            </p>

            <h2 className="ngi-section-heading pt-4">Contact</h2>
            <p>
              If you have questions about this policy, write to us at{" "}
              <a href={`mailto:${BUSINESS.email}`} className="ngi-link-underline text-[#7A5415]">
                {BUSINESS.email}
              </a>
              .
            </p>
          </div>
        </FadeIn>
      </section>
    </div>
  );
}
