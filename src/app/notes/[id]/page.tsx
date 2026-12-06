import NotePage from "@/components/notes/NotePage";

// Notes are private and rendered per request.
export const instant = false;

export default async function NotePageRoute({ params }: PageProps<"/notes/[id]">) {
  const { id } = await params;
  return <NotePage key={id} id={id} />;
}
