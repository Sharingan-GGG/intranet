# Signature Generator (`/signature-generator`)

Gives every staff member a correct, on-brand email signature for Gmail, with an admin portal
for staff and brands. Staff pick a brand, fill in their details, **Save my details**, then
**Copy signature**.

It was imported from
[`complex-travel-group/signature-generator`](https://github.com/complex-travel-group/signature-generator)
at commit **`f3e3289`**. That repo's README covers using the tool, the brands JSON, CSV import,
routine tasks and troubleshooting. This file only records **what changed in the port**. To pull
in later changes, diff the repo from `f3e3289` and replay them onto the files below.

## It's a separate tool

A self-contained module, built like `/security-quiz` and `/audit`: its own root layout (its own
`<html>`), CSS and database schema. It shares two things with the intranet:

- **Sign-in.** Identity comes from `payload.auth()` (Google Workspace SSO). The middleware
  already sends anyone without a session to `/login`. Every signed-in staff member can use it.
- **The light/dark choice.** `InitTheme` reads the visitor's saved intranet theme.

| Path | Who | What |
|---|---|---|
| `/signature-generator` | Everyone | Their own signature, with saved details |
| `/signature-generator/admin` | Admins | Dashboard |
| `/signature-generator/admin/staff` | Admins | Staff list, add, edit, import CSV |
| `/signature-generator/admin/brands` | Admins | Brands: look (JSON), email domain, webinar banner |
| `/signature-generator/admin/log` | Admins | Activity log (latest 200) |

There are no API routes: every write is a server action, which POSTs to the page URL.

## Who is an admin

| Who | Portal role |
|---|---|
| Payload role `super-admin` | **owner**, automatically |
| A row in `email_signature.admins` (lowercase email) | `editor` or `owner`, as set there |
| Everyone else, including Payload `admin` | none: their own signature only |

Owners can also delete staff and brands. The rule is `adminRole()` in
`src/lib/signature-generator/roles.ts`, tested in `roles.test.ts`.

## Code

```
src/app/signature-generator/              generator page, root layout, CSS, admin/**
src/components/signature-generator/       SignatureApp/Form/Template, Export, Instructions, admin/PageHeader
src/components/signature-generator/ui/    the standalone repo's shadcn components (Base UI flavour), unchanged
src/lib/signature-generator/              types, brands, email, validateBrand, db (row types),
                                          pg (pool), auth, roles, generatorData, accountActions, audit, paths
supabase/database/schemas/email_signature/   the schema (see its README)
```

## Changes from the standalone repo

| Area | Standalone repo | Intranet |
|---|---|---|
| Identity (`auth.ts`) | Supabase Auth session (`getClaims()`), Google or email + password | `payload.auth()` via `getCachedAuth`. Login pages, `/auth/callback`, `proxy.ts`, Sign out and the email-domain allow-list are gone (intranet SSO already restricts domains) |
| Admin check | `my_admin_role()` reading the Supabase token | `adminRole()` in `roles.ts`: Payload roles from the session, then `email_signature.admins` |
| Data access | supabase-js as the signed-in user, RLS decides | Direct `pg` pool (`max: 2`) as `payload_app`, which owns the tables (`pg.ts`). Server code is the gatekeeper: `requireAdmin()` first in every admin page and action |
| Own signature | `my_staff()` / `save_my_staff()` (person from the token) | `staff_for_user()` / `save_staff_for_user()`, given the **session** user's id and email |
| CSV import | supabase `upsert` | One `insert … select from jsonb_to_recordset … on conflict (email)`; duplicate emails in one file keep the last row |
| Paths | `/`, `/admin/...` | `/signature-generator`, `/signature-generator/admin/...` (Payload owns `/admin`). Literal prefixes in the admin pages; `paths.ts` for lib code |
| Layout | Own app root, Geist via `next/font/google` | Own root layout here, Geist from the `geist` package, `InitTheme`, "Back to intranet" instead of Sign out |
| Theme | `globals.css`, dark via `.dark` | `signature-generator.css`, same tokens, dark via `data-theme` |
| `cn()` | the `cn` npm package | the intranet's `@/utilities/ui` |
| UI kit | shadcn on `@base-ui/react` | Copied as is into `components/signature-generator/ui/` (the intranet's own kit is Radix) |
| Brand logos in `public/brands/` | Present | Not copied: brands use remote image URLs |
| Standalone files | `next.config.ts`, `vercel.json`, `Dockerfile`, `.github/`, scripts, `.agents/` | Dropped |

Dependencies added: `@base-ui/react` 1.9.0, `papaparse` 5.7.1, `@types/papaparse` (dev).

## Kill switch

`src/middleware.ts` gates `/signature-generator`. It's on in `next dev`. A production build
returns 404 unless the **server's runtime** `.env` has `SIGNATURE_GENERATOR_ENABLED=true`.

## Running locally

`.env.local` points at the **staging** database, so local and staging share data.

1. Apply the schema bundle to staging (see `supabase/database/schemas/email_signature/README.md`).
2. `pnpm dev`, sign in with Google, open `/signature-generator`.
3. Work through the test checklist in section 4.6 of the standalone README.

## Menu link

The intranet menu is managed in Payload, not code. Add a link to `/signature-generator` there
once it's switched on.
