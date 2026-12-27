import { readFile } from "node:fs/promises";
import path from "node:path";
import { CODE, cut } from "@/lib/code";
import { REPO } from "@/lib/python";

/** A piece of the real source, as it is on disk now: /api/code?part=loop. Only the pieces listed in lib/code.ts. */
export async function GET(req: Request) {
  const part = new URL(req.url).searchParams.get("part") ?? "";
  if (!Object.hasOwn(CODE, part)) return new Response("No such piece of code", { status: 400 });
  const { file } = CODE[part];
  const piece = cut(await readFile(/* turbopackIgnore: true */ path.join(REPO, file), "utf8"), CODE[part]);
  return piece ? Response.json({ file, ...piece }) : new Response(`${file} has changed: this piece is no longer there`, { status: 500 });
}
