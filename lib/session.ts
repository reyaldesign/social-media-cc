import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Call at the top of every page, layout and server action: layouts alone do not protect actions.
export async function requireUser() {
  const session = await auth();
  if (!session) redirect("/login");
  return session;
}
