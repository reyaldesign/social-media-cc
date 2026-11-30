import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { googleEnabled, localEnabled, signIn } from "@/auth";

const input = "field mt-3";
const button = "btn mt-4 w-full";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <h1 className="text-xl font-bold tracking-tight">Social Media Command Center</h1>
        <p className="mt-1 text-sm text-zinc-500">Reyal Design staff only</p>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">Sign in failed. Check your details and try again.</p>}

        {localEnabled && (
          <form
            action={async (fd: FormData) => {
              "use server";
              try {
                await signIn("credentials", {
                  email: fd.get("email"),
                  password: fd.get("password"),
                  redirectTo: "/",
                });
              } catch (e) {
                if (e instanceof AuthError) redirect("/login?error=1");
                throw e; // the success redirect is thrown too
              }
            }}
          >
            <input name="email" type="email" autoComplete="username" placeholder="Email" aria-label="Email" required className={input} />
            <input name="password" type="password" autoComplete="current-password" placeholder="Password" aria-label="Password" required className={input} />
            <button className={button}>Sign in</button>
          </form>
        )}

        {googleEnabled && (
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/" });
            }}
          >
            <button className={button}>Sign in with Google</button>
          </form>
        )}

        {!localEnabled && !googleEnabled && (
          <p className="mt-4 text-sm text-zinc-500">No sign-in method is configured.</p>
        )}
      </div>
    </main>
  );
}
