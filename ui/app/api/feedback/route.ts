import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

/** Marks an answer right or wrong, the same way `ask.py --feedback` does. */
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return new Response("JSON only", { status: 415 });
  const { trace_id, verdict } = (await req.json().catch(() => null)) ?? {};
  if (!/^[0-9a-f]{12}$/.test(trace_id ?? "") || !["right", "wrong"].includes(verdict)) {
    return new Response("Needs a trace id and right or wrong", { status: 400 });
  }
  try {
    await promisify(execFile)(process.env.PYTHON ?? "python3", ["ask.py", "--feedback", trace_id, verdict], {
      cwd: path.join(process.cwd(), ".."),
    });
    return new Response(null, { status: 204 });
  } catch (e) { // exit code 2: ask.py knows no such answer
    return (e as { code?: unknown }).code === 2 ? new Response("No saved answer with that id", { status: 404 }) : new Response("Not saved", { status: 500 });
  }
}
