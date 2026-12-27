import { spawn } from "node:child_process";
import path from "node:path";

const REPO = path.join(process.cwd(), "..");
const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";

/** Runs one request through the Python agent. */
const agent = (request: object) => {
  const child = spawn(/* turbopackIgnore: true */ process.env.PYTHON ?? "python3", ["-m", "hubops.live"], { cwd: REPO });
  child.stdin.on("error", () => {}); // a Python that never started is reported by the "error" and "close" events
  child.stdin.end(JSON.stringify(request));
  return child;
};

/** Which models this machine can run; null when the model server is off. With ?warm it also loads the usual one. */
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.has("warm")) agent({}).on("error", () => {});
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000), cache: "no-store" });
    const { models } = (await r.json()) as { models: { name: string }[] };
    return Response.json({ models: models.map((m) => m.name) });
  } catch {
    return Response.json({ models: null });
  }
}

/** Runs the Python agent on one question and passes its events through, one JSON object per line. */
export async function POST(req: Request) {
  // Only this page's own requests: another site cannot send JSON here without the browser asking first.
  if (!req.headers.get("content-type")?.startsWith("application/json")) return new Response("JSON only", { status: 415 });
  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 500) return new Response("Ask a question of up to 500 characters", { status: 400 });
  const history = Array.isArray(body.history) ? body.history.filter((id: unknown) => /^[0-9a-f]{12}$/.test(String(id))) : [];
  const model = /^[\w.:/-]{1,80}$/.test(body.model ?? "") ? body.model : undefined;

  const child = agent({ question, history, model, playbooks: body.playbooks !== false });

  let stderr = "";
  child.stderr.on("data", (d) => (stderr += d));
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const fail = (message: string) =>
        controller.enqueue(new TextEncoder().encode(JSON.stringify({ kind: "error", t: 0, message }) + "\n"));
      let open = true;
      const close = () => {
        if (open) controller.close();
        open = false;
      };
      child.stdout.on("data", (d) => open && controller.enqueue(d));
      child.on("error", (e) => {
        if (open) fail(`Python did not start: ${e.message}`);
        close();
      });
      child.on("close", (code) => {
        if (open && code) fail(`The agent stopped: ${stderr.trim().split("\n").pop()}`);
        close();
      });
      req.signal.addEventListener("abort", () => {
        open = false;
        child.kill();
      });
    },
    cancel() {
      child.kill();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
