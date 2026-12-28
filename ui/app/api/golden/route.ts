import { hubops } from "@/lib/python";

export const dynamic = "force-dynamic"; // read the eval files on each visit, not once at build time

/** Every question of the golden dataset with its right answer and what the agent last said. */
export const GET = () => hubops("golden");
