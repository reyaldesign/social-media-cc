import Link from "next/link";
import { currentAccount, getAccounts } from "@/lib/accounts";
import { requireUser } from "@/lib/session";
import { logout, switchAccount } from "./actions";
import TopNav from "./nav";
import Switcher from "./switcher";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const accounts = await getAccounts();
  const current = await currentAccount(accounts);

  return (
    <div className="min-h-screen bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--brand)] focus:shadow-lg"
      >
        Skip to content
      </a>
      <header className="no-print bg-[var(--brand)] text-white">
        <div className="flex h-14 items-center gap-1 px-2 sm:gap-2 sm:px-3 md:px-5">
          {/* The Reyal Design "R" mark on a white tile, so its dark red reads on the dark bar. */}
          <Link href="/" aria-label="Reyal Design Command Center home" title="Reyal Design" className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1 sm:mr-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/reyal-mark.png" alt="Reyal Design" width={128} height={141} className="h-full w-full object-contain" />
          </Link>
          <TopNav />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
            {accounts.length > 0 && <Switcher accounts={accounts} current={current?.id} action={switchAccount} />}
            <form action={logout}>
              <button title={`Sign out ${session.user?.email ?? ""}`} aria-label="Sign out" className="flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-semibold text-white/75 hover:text-white">
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
                </svg>
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
        <div className="h-0.5 bg-[var(--accent)]" />
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
    </div>
  );
}
