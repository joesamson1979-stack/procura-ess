import { describe, expect, it } from "vitest";
import { ACTIVE_LOCALES, SITEMAP_PATHS } from "../locale";

describe("professional resources SEO eligibility", () => {
  it("adds only the substantive public hub to the static sitemap", () => {
    const paths = SITEMAP_PATHS.map((entry) => entry.path);
    expect(paths).toContain("/professional-resources");
    expect(paths).not.toContain("/admin/editorial");
    expect(paths).not.toContain("/professional-resources/organisations");
    expect(paths).not.toContain("/professional-resources/experts");
    expect(SITEMAP_PATHS).toHaveLength(22);
    expect(SITEMAP_PATHS.length * ACTIVE_LOCALES.length).toBe(110);
  });
});