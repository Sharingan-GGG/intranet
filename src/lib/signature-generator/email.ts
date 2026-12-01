import type { Brand } from "./types";

/**
 * The email address shown in a signature: the signed-in person's name before the @,
 * plus the chosen brand's alias domain.
 *
 *   john@complextravel.com.au + Flat Beds (flatbeds.com.au) → john@flatbeds.com.au
 *
 * A brand without an emailDomain keeps the sign-in email as it is.
 */
export function signatureEmail(loginEmail: string, brand: Pick<Brand, "emailDomain"> | undefined): string {
  const email = loginEmail.trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at < 1 || !brand?.emailDomain) return email;
  return `${email.slice(0, at)}@${brand.emailDomain}`;
}
