import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
export const REPO = path.join(process.cwd(), "..");

/** Runs one of the hubops modules that print JSON and passes it on. Callers check the arguments first. */
export async function hubops(module: string, ...args: string[]) {
  try {
    const { stdout } = await run(/* turbopackIgnore: true */ process.env.PYTHON ?? "python3", ["-m", `hubops.${module}`, ...args], { cwd: REPO });
    return new Response(stdout, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (e) {
    return new Response(String((e as { stderr?: string }).stderr || e).trim().split("\n").pop(), { status: 500 });
  }
}
