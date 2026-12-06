# Signature Generator (`/signature-generator`)

Gives every staff member a correct, on-brand email signature for Gmail, with an admin portal
for users and brands. Staff pick a brand and **Copy signature**. Their details come from their
Google Workspace profile and can't be edited here (see [Google Workspace sync](#google-workspace-sync)).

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
| `/signature-generator` | Everyone | Their own signature, from their Workspace profile |
| `/signature-generator/admin` | Admins | Dashboard |
| `/signature-generator/admin/users` | Admins | Read-only copy of Workspace users with search, **Sync from Workspace** (`/admin/staff` redirects here) |
| `/signature-generator/<name>` | Admins | One person's signature, opened by clicking their row. `<name>` is their email before the @ (`profilePath()` in `paths.ts`) |
| `/signature-generator/admin/brands` | Admins | Brands: look (JSON), email domain, webinar banner |
| `/signature-generator/admin/log` | Admins | Activity log (latest 200) |

There are no API routes: every write is a server action, which POSTs to the page URL.

## Who is an admin

| Who | Portal role |
|---|---|
| Payload role `super-admin` | **owner**, automatically |
| A row in `email_signature.admins` (lowercase email) | `editor` or `owner`, as set there |
| Everyone else, including Payload `admin` | none: their own signature only |

Owners can also delete brands. The rule is `adminRole()` in
`src/lib/signature-generator/roles.ts`, tested in `roles.test.ts`.

## Google Workspace sync

Workspace is the only source of people. Add, change and remove people in **Google Admin**;
the Users page has no add, edit, delete or CSV import. `src/lib/signature-generator/workspace.ts`
copies Workspace into `email_signature.staff`:

- **Sync from Workspace** (Users page, owners and editors) copies every user. Suspended users
  and users no longer in Workspace become inactive (never deleted). Logged as `sync`.
- **Opening `/signature-generator`** refreshes the signed-in person's own row live. If the
  Directory API fails, the stored row is used and a note says so.

| Workspace | `staff` column | In the signature |
|---|---|---|
| `name.givenName` / `familyName` | `first_name` / `last_name` | Name |
| primary `organizations.title` | `job_title` | Job title |
| work phone, else mobile | `phone` | "labelled" brands: **D:**. Others: first number |
| `Employee_Information.Second_Phone` | `direct_line` | "combined" brands: after the `\|`. Labelled brands show the brand's main number as **P:** instead |
| `Employee_Information.Working_Hours` (leading `Hours:` removed) | `hours` | Hours; blank = the brand's hours |
| `thumbnailPhotoUrl` (Google profile photo, size suffix set to `=s400`); else `Employee_Information.Photo` (https only) | `photo_url` | Photo |
| `orgUnitPath` | `org_unit_path` | Users page only |

The D:/P: choice happens when drawing (`staffToData()` in `db.ts`, tested in `workspace.test.ts`).
It reuses the existing `admin.directory.user.readonly` delegation in `src/lib/google-admin.ts`;
`projection=full` adds the custom attributes. The brand isn't stored: people pick it and the
browser remembers it (`localStorage`). `staff.brand_id` and `user_id` are leftovers from the
save flow and aren't written any more.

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
| Own signature | `my_staff()` / `save_my_staff()`, Save my details | Read from Google Workspace by the **session** email; nothing is saved by the person |
| Staff list | Add, edit, CSV import, deactivate, delete | Read-only Users page synced from Workspace |
| Paths | `/`, `/admin/...` | `/signature-generator`, `/signature-generator/admin/...` (Payload owns `/admin`). Literal prefixes in the admin pages; `paths.ts` for lib code |
| Layout | Own app root, Geist via `next/font/google` | Own root layout here, Geist from the `geist` package, `InitTheme`, "Back to intranet" instead of Sign out |
| Theme | `globals.css`, dark via `.dark` | `signature-generator.css`, same tokens, dark via `data-theme` |
| `cn()` | the `cn` npm package | the intranet's `@/utilities/ui` |
| UI kit | shadcn on `@base-ui/react` | Copied as is into `components/signature-generator/ui/` (the intranet's own kit is Radix) |
| Brand logos in `public/brands/` | Present | Not copied: brands use remote image URLs |
| Standalone files | `next.config.ts`, `vercel.json`, `Dockerfile`, `.github/`, scripts, `.agents/` | Dropped |

Dependency added: `@base-ui/react` 1.9.0. (`papaparse` came with CSV import and went with it.)

## Kill switch

`src/middleware.ts` gates `/signature-generator`. It's on in `next dev`. A production build
returns 404 unless the **server's runtime** `.env` has `SIGNATURE_GENERATOR_ENABLED=true`.

## Running locally

`.env.local` points at the **staging** database, so local and staging share data.

1. Apply the schema bundle to staging (see `supabase/database/schemas/email_signature/README.md`).
2. `pnpm dev`, sign in with Google, open `/signature-generator`.
3. Open `/signature-generator/admin/users` and press **Sync from Workspace**.

## Menu link

The intranet menu is managed in Payload, not code. Add a link to `/signature-generator` there
once it's switched on.
