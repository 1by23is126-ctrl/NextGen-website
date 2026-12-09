import { useEffect } from "react";

const DEFAULT_TITLE = "NextGen Interiors — Interior Architecture Studio";
const DEFAULT_DESC =
  "NextGen Interiors is a Bengaluru-based interior architecture studio crafting considered residential, hospitality, and commercial spaces across India.";

export default function PageMeta({ title, description }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | NextGen Interiors` : DEFAULT_TITLE;
    const desc = description || DEFAULT_DESC;

    document.title = fullTitle;

    const updateMeta = (selector, content) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute("content", content);
    };

    updateMeta('meta[name="description"]', desc);
    updateMeta('meta[property="og:title"]', fullTitle);
    updateMeta('meta[property="og:description"]', desc);
    updateMeta('meta[name="twitter:title"]', fullTitle);
    updateMeta('meta[name="twitter:description"]', desc);
  }, [title, description]);

  return null;
}
