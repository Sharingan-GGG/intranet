import { redirect } from "next/navigation";
import SignatureApp from "@/components/signature-generator/SignatureApp";
import { getAdmin, getCurrentUser } from "@/lib/signature-generator/auth";
import type { Person } from "@/lib/signature-generator/db";
import { loadGeneratorData } from "@/lib/signature-generator/generatorData";

// Built on every visit: it shows the signed-in person's live Workspace details
export const dynamic = "force-dynamic";

/**
 * The generator. Every detail comes from the signed-in person's Google Workspace profile and
 * is read-only here; only the brand can be picked. Fixes are made in Google Admin.
 */
export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login"); // the middleware normally catches this first

  const [{ brands, me, stale }, admin] = await Promise.all([loadGeneratorData(user), getAdmin()]);

  if (me && !me.active) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8 text-center text-muted-foreground">
        Your signature has been switched off. Please contact an admin if this is a mistake.
      </main>
    );
  }

  // Not in Workspace and never synced: start from the intranet name
  const [first = "", ...rest] = user.name.split(/\s+/).filter(Boolean);
  const person: Person = me ?? {
    email: user.email, first_name: first, last_name: rest.join(" "),
    job_title: "", phone: "", direct_line: "", hours: "", photo_url: "",
  };

  return (
    <SignatureApp brands={brands} person={person} loginEmail={user.email}
      notice={stale ? "Couldn't reach Google Workspace, so these are the last synced details." : !me ? "Your Google profile wasn't found." : null}
      isAdmin={admin.ok} />
  );
}
