import { cookies } from "next/headers";
import { db } from "@/lib/db";

export type Account = {
  id: number;
  name: string;
  niche: string;
  tt: string | null;
  ig: string | null;
  yt: string | null;
  hashtags: string[];
  image: string | null;
  role: string | null;
  networks: string[]; // networks that have data, for the brand picker
};

export async function getAccounts(): Promise<Account[]> {
  const { rows } = await db.query(
    `select a.*, coalesce((select array_agg(distinct m.network order by m.network) from metrics m where m.account_id = a.id), '{}') as networks
       from accounts a order by a.name`,
  );
  return rows;
}

// Selected account lives in a cookie; falls back to the first account.
export async function currentAccount(accounts: Account[]) {
  const id = Number((await cookies()).get("account")?.value);
  return accounts.find((a) => a.id === id) ?? accounts[0];
}
