import type { Metadata } from "next";
import NotesWorkspace from "@/components/notes/NotesWorkspace";

export const metadata: Metadata = {
  title: "Notes | Reblet",
  description: "Notes, to-do lists, interview prep and job trackers on Reblet. Share any page with a link.",
  robots: { index: false, follow: false },
};

export default function NotesLayout({ children }: LayoutProps<"/notes">) {
  return <NotesWorkspace>{children}</NotesWorkspace>;
}
