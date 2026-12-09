import { getCallStore } from "@/lib/call-store";
import { runCallJobs } from "@/lib/call-jobs";

export const dynamic = "force-dynamic";

// Vercel Cron calls this daily (vercel.json) with "Bearer CRON_SECRET"; anyone else is refused.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });
  const store = getCallStore();
  if (!store) return Response.json({ checked: 0, failed: 0 });
  return Response.json(await runCallJobs(store));
}
