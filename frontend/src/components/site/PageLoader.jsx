import { memo } from "react";

/**
 * Artificial initial page-loading barriers have been removed so first-paint
 * content renders immediately without delay.
 */
const PageLoader = memo(function PageLoader() {
  return null;
});

export default PageLoader;
