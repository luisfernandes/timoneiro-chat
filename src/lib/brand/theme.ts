import type { CSSProperties } from "react";
import type { BrandProfile } from "./types";

/**
 * Map a brand profile onto the CSS custom properties consumed by the chat UI.
 * Returned as a `style` object so it can be applied to a wrapper element,
 * scoping the theme without a global stylesheet rewrite.
 */
export function brandToCssVars(brand: BrandProfile): CSSProperties {
  return {
    "--background": brand.colors.background,
    "--surface": brand.colors.surface,
    "--text": brand.colors.text,
    "--muted": brand.colors.muted,
    "--primary": brand.colors.primary,
    "--secondary": brand.colors.secondary,
    "--font-heading": brand.fonts.heading,
    "--font-body": brand.fonts.body,
  } as CSSProperties;
}
