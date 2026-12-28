import type { Metadata } from "next";
import Notes from "@/components/Notes";

export const metadata: Metadata = { title: "Notes: Hub Ops Agent" };

export default function Page() {
  return <Notes />;
}
