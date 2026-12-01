import { redirect } from "next/navigation";
import SignatureApp from "@/components/signature-generator/SignatureApp";
import { getAdmin, getCurrentUser } from "@/lib/signature-generator/auth";
import { initialSignatureData } from "@/lib/signature-generator/brands";
import { staffToData } from "@/lib/signature-generator/db";
import { signatureEmail } from "@/lib/signature-generator/email";
import { loadGeneratorData } from "@/lib/signature-generator/generatorData";

// Built on every visit: it shows the signed-in person's own saved details
export const dynamic = "force-dynamic";

/**
 * The generator. Signed-in people land here with their saved details already filled in.
 * First visit (nothing saved yet): the form starts empty, with their name from the intranet.
 */
export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login"); // the middleware normally catches this first

  const [{ brands, me }, admin] = await Promise.all([loadGeneratorData(user), getAdmin()]);

  if (me && !me.active) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8 text-center text-muted-foreground">
        Your signature has been switched off. Please contact an admin if this is a mistake.
      </main>
    );
  }

  const fallbackBrand = brands[0];
  let initialData = null;
  if (me) {
    initialData = staffToData(me, brands.find((b) => b.id === me.brand_id) ?? fallbackBrand);
  } else if (fallbackBrand) {
    // The intranet keeps one full name (synced from Google); split it as a starting point
    const [first = "", ...rest] = user.name.split(/\s+/).filter(Boolean);
    initialData = {
      ...initialSignatureData(fallbackBrand.id),
      fName: first,
      lName: rest.join(" "),
      email: signatureEmail(user.email, fallbackBrand),
    };
  }

  return (
    <SignatureApp brands={brands} initialData={initialData} loginEmail={user.email}
      hasSaved={Boolean(me)} isAdmin={admin.ok} />
  );
}
