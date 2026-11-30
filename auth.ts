import { timingSafeEqual } from "node:crypto";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

const domain = (process.env.ALLOWED_EMAIL_DOMAIN ?? "reyaldesign.com").toLowerCase();

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const googleEnabled = !!process.env.AUTH_GOOGLE_ID;
// ponytail: single env-var login for local dev only. Remove LOCAL_LOGIN on the VPS once Google is set up.
export const localEnabled = process.env.LOCAL_LOGIN === "true";

const providers: Provider[] = [];
if (googleEnabled) providers.push(Google({ authorization: { params: { hd: domain } } }));
if (localEnabled)
  providers.push(
    Credentials({
      credentials: { email: {}, password: {} },
      authorize(c) {
        const ok =
          same(String(c.email ?? "").toLowerCase(), (process.env.LOCAL_LOGIN_EMAIL ?? "").toLowerCase()) &&
          same(String(c.password ?? ""), process.env.LOCAL_LOGIN_PASSWORD ?? "");
        return ok ? { id: "local", email: process.env.LOCAL_LOGIN_EMAIL, name: "Local admin" } : null;
      },
    }),
  );

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    // The hd param above is only a hint; this server-side check is the real gate for Google.
    signIn({ account, profile }) {
      if (account?.provider === "credentials") return true;
      return (
        profile?.email_verified === true &&
        typeof profile.email === "string" &&
        profile.email.toLowerCase().endsWith(`@${domain}`)
      );
    },
  },
});
