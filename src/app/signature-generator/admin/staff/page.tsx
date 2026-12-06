import { redirect } from "next/navigation";

// Staff was renamed to Users
export default function StaffRedirect() {
  redirect("/signature-generator/admin/users");
}
