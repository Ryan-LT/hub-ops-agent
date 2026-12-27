import { FILES } from "@/lib/data";
import { hubops } from "@/lib/python";

/** One page of a raw export, read from the file itself: /api/data?file=scans&rule=D1&page=0 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const file = q.get("file") ?? "scans", rule = q.get("rule") ?? "all", page = q.get("page") ?? "0";
  if (!Object.hasOwn(FILES, file) || !/^(all|[A-Z]\d)$/.test(rule) || !/^\d{1,5}$/.test(page)) return new Response("No such page", { status: 400 });
  return hubops("raw", file, rule, page);
}
