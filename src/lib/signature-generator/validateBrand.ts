/*
 * Checks a brand definition and returns a clean copy (unknown keys are dropped).
 * Used by the Brands admin page: in the browser for the live preview, and again on the
 * server (app/admin/brands/actions.ts) before saving. It imports only types, so it's
 * safe to use on both sides.
 * Rules mirror the `Brand` type in src/lib/types.ts — update both together.
 *
 * Images and links in a signature must be public https:// URLs, otherwise they break in
 * recipients' inboxes, so URL fields are checked for that.
 */
import type { CSSProperties } from "react";
import type { Brand, BrandLayout, SocialLink, WebinarBanner } from "@/lib/signature-generator/types";

export type ValidationResult = { ok: true; brand: Brand } | { ok: false; errors: string[] };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DOMAIN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

export function validateBrand(input: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (field: string, msg: string) => errors.push(`${field}: ${msg}`);

  if (!isObj(input)) return { ok: false, errors: ["Body must be a brand object."] };

  // --- field helpers (each records an error and returns undefined when invalid) ---
  const str = (o: Obj, key: string, field: string, required: boolean) => {
    const v = o[key];
    if (v === undefined || v === null || v === "") {
      if (required) err(field, "is required");
      return undefined;
    }
    if (typeof v !== "string") return void err(field, "must be text");
    return v.trim();
  };
  const url = (o: Obj, key: string, field: string, required: boolean, httpsOnly = true) => {
    const v = str(o, key, field, required);
    if (v === undefined) return undefined;
    try {
      const u = new URL(v);
      if (httpsOnly ? u.protocol !== "https:" : !["https:", "http:"].includes(u.protocol))
        return void err(field, httpsOnly ? "must start with https://" : "must be a web link");
    } catch {
      return void err(field, "must be a full link, e.g. https://example.com/image.png");
    }
    return v;
  };
  const num = (o: Obj, key: string, field: string, min: number, max: number) => {
    const v = o[key];
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
      return void err(field, `must be a number from ${min} to ${max}`);
    return v;
  };
  const oneOf = <T extends string>(o: Obj, key: string, field: string, options: readonly T[], required: boolean) => {
    const v = o[key];
    if (v === undefined && !required) return undefined;
    if (!options.includes(v as T)) return void err(field, `must be one of: ${options.join(", ")}`);
    return v as T;
  };
  const bool = (o: Obj, key: string, field: string) => {
    const v = o[key];
    if (v === undefined) return undefined;
    if (typeof v !== "boolean") return void err(field, "must be true or false");
    return v;
  };
  /** Inline CSS object: string or number values only (no nested objects/functions). */
  const css = (v: unknown, field: string, required: boolean): CSSProperties | undefined => {
    if (v === undefined && !required) return undefined;
    if (!isObj(v)) return void err(field, "must be an object of CSS properties");
    for (const [k, val] of Object.entries(v)) {
      if (typeof val !== "string" && typeof val !== "number") err(`${field}.${k}`, "must be text or a number");
      // Block CSS that can run script or load from odd places in old email clients.
      if (typeof val === "string" && /expression\(|javascript:/i.test(val)) err(`${field}.${k}`, "contains a disallowed value");
    }
    return v as CSSProperties;
  };

  // --- top level ---
  const id = str(input, "id", "id", true);
  if (id !== undefined && !SLUG.test(id)) err("id", 'lower-case letters, numbers and dashes only, e.g. "flat-beds"');
  // "new" would clash with the /admin/brands/new page.
  if (id === "new") err("id", `"${id}" is reserved`);

  const brand: Partial<Brand> = {
    id,
    name: str(input, "name", "name", true),
    logo: url(input, "logo", "logo", true),
    website: url(input, "website", "website", true, false),
    emailDomain: str(input, "emailDomain", "emailDomain", false)?.toLowerCase().replace(/^@/, ""),
    fontFamily: str(input, "fontFamily", "fontFamily", false) ?? "Arial, sans-serif",
    mainPhone: str(input, "mainPhone", "mainPhone", false),
    hours: str(input, "hours", "hours", false),
    legalTitle: str(input, "legalTitle", "legalTitle", false),
    legal: str(input, "legal", "legal", false),
  };
  if (brand.emailDomain && !DOMAIN.test(brand.emailDomain))
    err("emailDomain", 'must be a domain like "flatbeds.com.au" (no @, no https://)');

  // --- icons ---
  if (input.icons !== undefined && !isObj(input.icons)) err("icons", "must be an object");
  const icons = isObj(input.icons) ? input.icons : {};
  brand.icons = {};
  for (const key of ["email", "phone", "main", "web"] as const) {
    const v = url(icons, key, `icons.${key}`, false);
    if (v) brand.icons[key] = v;
  }

  // --- socials ---
  const socials = input.socials ?? [];
  if (!Array.isArray(socials)) err("socials", "must be a list");
  else
    brand.socials = socials.flatMap((s, i): SocialLink[] => {
      if (!isObj(s)) { err(`socials[${i}]`, "must be an object"); return []; }
      const item = {
        label: str(s, "label", `socials[${i}].label`, true),
        url: url(s, "url", `socials[${i}].url`, true, false),
        icon: url(s, "icon", `socials[${i}].icon`, true),
      };
      return item.label && item.url && item.icon ? [item as SocialLink] : [];
    });

  // --- webinar banner (one per brand, switched on/off by admins) ---
  if (input.webinarBanner !== undefined) {
    if (!isObj(input.webinarBanner)) err("webinarBanner", "must be an object");
    else {
      const b = input.webinarBanner;
      const enabled = bool(b, "enabled", "webinarBanner.enabled") ?? false;
      const banner: WebinarBanner = {
        enabled,
        // The image is only required while the banner is switched on
        image: url(b, "image", "webinarBanner.image", enabled),
        link: url(b, "link", "webinarBanner.link", false, false),
        alt: str(b, "alt", "webinarBanner.alt", false),
      };
      brand.webinarBanner = banner;
    }
  }

  // --- layout ---
  if (!isObj(input.layout)) err("layout", "is required");
  else {
    const L = input.layout;
    const p = isObj(L.photo) ? L.photo : (err("layout.photo", "is required"), {} as Obj);
    const layout: Partial<BrandLayout> = {
      container: css(L.container, "layout.container", true),
      photo: {
        side: oneOf(p, "side", "layout.photo.side", ["left", "right"] as const, true)!,
        cellWidth: num(p, "cellWidth", "layout.photo.cellWidth", 10, 60)!,
        align: oneOf(p, "align", "layout.photo.align", ["left", "center"] as const, true)!,
        size: num(p, "size", "layout.photo.size", 40, 300)!,
        style: css(p.style, "layout.photo.style", false),
        ring: str(p, "ring", "layout.photo.ring", false),
      },
      detailsPadding: str(L, "detailsPadding", "layout.detailsPadding", true),
      iconSize: num(L, "iconSize", "layout.iconSize", 8, 40),
      iconGap: num(L, "iconGap", "layout.iconGap", 0, 30),
      phoneMode: oneOf(L, "phoneMode", "layout.phoneMode", ["combined", "labelled"] as const, true),
      websiteRow: bool(L, "websiteRow", "layout.websiteRow"),
      hoursPosition: oneOf(L, "hoursPosition", "layout.hoursPosition", ["afterTitle", "afterContacts"] as const, false),
      hoursStyle: oneOf(L, "hoursStyle", "layout.hoursStyle", ["italic", "plain"] as const, false),
      bannerPaddingTop: num(L, "bannerPaddingTop", "layout.bannerPaddingTop", 0, 100),
      legalFontSize: num(L, "legalFontSize", "layout.legalFontSize", 6, 20),
    };
    brand.layout = layout as BrandLayout;
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, brand: JSON.parse(JSON.stringify(brand)) as Brand }; // drops undefined keys
}
