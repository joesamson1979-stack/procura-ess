import { describe, expect, it } from "vitest";
import {
  canTransition,
  isPublicEditorialRecord,
  normalizeEditorialLinks,
  validateHttpsUrl,
} from "./editorial-policy";

describe("editorial lifecycle policy", () => {
  it("allows review and publication but blocks skipping governance steps", () => {
    expect(canTransition("draft", "pending_review")).toBe(true);
    expect(canTransition("pending_review", "approved")).toBe(true);
    expect(canTransition("approved", "published")).toBe(true);
    expect(canTransition("draft", "published")).toBe(false);
  });

  it("requires an approved/published substantive record for public eligibility", () => {
    expect(isPublicEditorialRecord("published", true)).toBe(true);
    expect(isPublicEditorialRecord("approved", true)).toBe(true);
    expect(isPublicEditorialRecord("draft", true)).toBe(false);
    expect(isPublicEditorialRecord("published", false)).toBe(false);
  });
});

describe("editorial outbound URL policy", () => {
  it("accepts public HTTPS URLs and rejects unsafe protocols or private hosts", () => {
    expect(validateHttpsUrl("https://www.fingrid.fi/en/")).toBe("https://www.fingrid.fi/en/");
    expect(() => validateHttpsUrl("http://example.com")).toThrow("public HTTPS URL");
    expect(() => validateHttpsUrl("https://127.0.0.1/private")).toThrow("public HTTPS URL");
    expect(() => validateHttpsUrl("https://localhost/private")).toThrow("public HTTPS URL");
    expect(() => validateHttpsUrl("javascript:alert(1)")).toThrow("public HTTPS URL");
  });

  it("marks UGC and paid links correctly and requires a visible disclosure", () => {
    expect(normalizeEditorialLinks([{ label: "Community note", url: "https://example.com", classification: "ugc" }])[0]?.rel).toBe("ugc nofollow");
    expect(normalizeEditorialLinks([{ label: "Partner", url: "https://example.com", classification: "sponsored", disclosure: "Sponsored reference." }])[0]?.rel).toBe("sponsored nofollow");
    expect(() => normalizeEditorialLinks([{ label: "Partner", url: "https://example.com", classification: "affiliate" }])).toThrow("requires a disclosure");
    expect(() => normalizeEditorialLinks([{ label: "Unsafe", url: "https://example.com", classification: "unsafe" }])).toThrow("not safe to render");
  });
});