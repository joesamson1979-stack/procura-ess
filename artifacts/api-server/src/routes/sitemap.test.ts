import { describe, expect, it, vi } from "vitest";

const chain = {
  from: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
};
chain.from.mockReturnValue(chain);
chain.where.mockReturnValue(chain);
chain.orderBy.mockResolvedValue([]);

vi.mock("@workspace/db", () => ({
  db: { select: vi.fn(() => chain) },
  editorialResourcesTable: { slug: { name: "slug" }, status: { name: "status" }, substantive: { name: "substantive" } },
  editorialOrganisationsTable: { slug: { name: "slug" }, status: { name: "status" }, substantive: { name: "substantive" } },
  editorialContributorsTable: { slug: { name: "slug" }, status: { name: "status" }, substantive: { name: "substantive" } },
}));

import { renderSitemapXml } from "./sitemap";

describe("canonical sitemap", () => {
  it("keeps the established public pages, adds the professional hub, and excludes private paths", async () => {
    const xml = await renderSitemapXml();
    expect(xml).toContain("<loc>https://procuraess.fi/professional-resources</loc>");
    expect(xml).toContain("<loc>https://procuraess.fi/fi/professional-resources</loc>");
    expect(xml).toContain("<loc>https://procuraess.fi/knowledge</loc>");
    expect(xml).not.toContain("/admin/");
    expect(xml).not.toContain("/api/");
    expect(xml).not.toContain("editorial_contacts");
    expect((xml.match(/<url>/g) ?? [])).toHaveLength(110);
  });
});