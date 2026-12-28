import { hubops } from "@/lib/python";

export const dynamic = "force-dynamic"; // read the files on each visit, not once at build time

/** The lines and sums behind one number of the demo. */
export const GET = () => hubops("trail");
