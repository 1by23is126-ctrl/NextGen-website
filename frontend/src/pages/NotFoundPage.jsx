import { Link } from "react-router-dom";
import { ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

export default function NotFoundPage() {
  return (
    <div data-testid="not-found-page" className="ngi-page-shell bg-[#FCFBF8] min-h-[82vh] flex items-center">
      <PageMeta
        title="Page Not Found"
        description="The requested page could not be found on NextGen Interiors."
      />
      <div className="ngi-page-hero max-w-4xl">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />404 &middot; Off the floor plan
          </div>
          <h1 className="ngi-page-title-lg max-w-none">
            <RevealText text="This page" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">was never drawn</em>.
          </h1>
          <p className="mt-8 max-w-xl ngi-page-body">
            We could not find what you were looking for. Perhaps a wall was moved. Return home — or explore what we have built.
          </p>
          <div className="mt-12 flex flex-wrap gap-4">
            <Link to="/" data-testid="notfound-home" className="ngi-button-primary">
              Return Home
            </Link>
            <Link to="/portfolio" className="ngi-button-secondary">
              View Portfolio
            </Link>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
