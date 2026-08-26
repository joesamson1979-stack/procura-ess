import net from "node:net";
import {
  EDITORIAL_LIFECYCLE_STATES,
  type EditorialLifecycleState,
} from "@workspace/db";

export const PUBLIC_EDITORIAL_STATUSES = ["approved", "published"] as const;
export const OUTREACH_STATUSES = [
  "planned",
  "drafted",
  "sent",
  "follow_up",
  "replied",
  "declined",
  "complete",
  "paused",
] as const;
export const CONTRIBUTION_STATUSES = [
  "not_discussed",
  "invited",
  "submitted",
  "approved",
  "published",
  "declined",
] as const;
export const LINK_STATUSES = ["unknown", "not_applicable", "pending", "live", "removed", "rejected"] as const;
export const LINK_CLASSIFICATIONS = ["editorial", "ugc", "sponsored", "affiliate", "rejected", "unsafe"] as const;

const transitions: Record<EditorialLifecycleState, readonly EditorialLifecycleState[]> = {
  draft: ["pending_review", "rejected"],
  pending_review: ["draft", "approved", "rejected"],
  approved: ["published", "suspended", "archived", "draft"],
  published: ["pending_review", "suspended", "archived"],
  suspended: ["approved", "archived", "draft"],
  archived: ["draft"],
  rejected: ["draft"],
};

export function isEditorialStatus(value: unknown): value is EditorialLifecycleState {
  return typeof value === "string" && (EDITORIAL_LIFECYCLE_STATES as readonly string[]).includes(value);
}

export function canTransition(from: EditorialLifecycleState, to: EditorialLifecycleState): boolean {
  return from === to || transitions[from].includes(to);
}

export function isPublicEditorialRecord(status: unknown, substantive: unknown): boolean {
  return typeof status === "string"
    && (PUBLIC_EDITORIAL_STATUSES as readonly string[]).includes(status)
    && substantive === true;
}

function isPrivateHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (normalized === "localhost" || normalized.endsWith(".localhost") || normalized.endsWith(".internal")) return true;
  if (net.isIP(normalized) === 4) {
    const [a, b] = normalized.split(".").map(Number);
    return a === 10 || a === 127 || (a === 169 && b === 254) || (a === 192 && b === 168)
      || (a === 172 && b >= 16 && b <= 31);
  }
  if (net.isIP(normalized) === 6) {
    return normalized === "::1" || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80:");
  }
  return false;
}

/** Validate without fetching: this deliberately prevents SSRF by never dereferencing user URLs. */
export function validateHttpsUrl(value: unknown, field = "URL"): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) throw new Error(`${field} must be a valid HTTPS URL`);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${field} must be a valid HTTPS URL`);
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || isPrivateHost(parsed.hostname)) {
    throw new Error(`${field} must use a public HTTPS URL`);
  }
  return parsed.toString();
}

export function validateSlug(value: unknown): string {
  if (typeof value !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 160) {
    throw new Error("slug must contain lowercase letters, numbers, and hyphens");
  }
  return value;
}

export function validateText(value: unknown, field: string, max: number, required = true): string {
  if (typeof value !== "string" || value.length > max || (required && value.trim().length === 0)) {
    throw new Error(`${field} is invalid`);
  }
  return value;
}

export interface EditorialLinkInput {
  label: string;
  url: string;
  classification?: string;
  disclosure?: string | null;
}

export interface SafeEditorialLink {
  label: string;
  url: string;
  classification: "editorial" | "ugc" | "sponsored" | "affiliate";
  rel: string | null;
  disclosure?: string;
}

export function normalizeEditorialLinks(value: unknown): SafeEditorialLink[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > 20) throw new Error("outboundLinks must be an array");
  return value.map((raw, index) => {
    if (!raw || typeof raw !== "object") throw new Error(`outboundLinks[${index}] is invalid`);
    const item = raw as Partial<EditorialLinkInput>;
    const label = validateText(item.label, `outboundLinks[${index}].label`, 160);
    const url = validateHttpsUrl(item.url, `outboundLinks[${index}].url`);
    if (!url) throw new Error(`outboundLinks[${index}].url is required`);
    const classification = item.classification ?? "editorial";
    if (!(LINK_CLASSIFICATIONS as readonly string[]).includes(classification)) {
      throw new Error(`outboundLinks[${index}].classification is invalid`);
    }
    if (classification === "rejected" || classification === "unsafe") {
      throw new Error(`outboundLinks[${index}] is not safe to render`);
    }
    const disclosure = item.disclosure == null ? undefined : validateText(item.disclosure, `outboundLinks[${index}].disclosure`, 500);
    if ((classification === "sponsored" || classification === "affiliate") && !disclosure) {
      throw new Error(`outboundLinks[${index}] requires a disclosure`);
    }
    const publicClassification = classification as SafeEditorialLink["classification"];
    return {
      label,
      url,
      classification: publicClassification,
      rel: publicClassification === "editorial" ? null : publicClassification === "ugc" ? "ugc nofollow" : "sponsored nofollow",
      ...(disclosure ? { disclosure } : {}),
    };
  });
}