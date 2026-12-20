import type { Metadata } from "next";
import ListHub from "@/components/ListHub";
import { roleLinks } from "@/lib/list-links";

const title = "Jobs by Role in the US & Canada";
const description = "Browse open jobs by role: software, data, hardware, product, sales, marketing, finance, internships and more, with how many each has right now.";

export const metadata: Metadata = {
  title: `${title} | Reblet`,
  description,
  openGraph: { title, description, type: "website", url: "https://www.reblet.com/jobs/roles", siteName: "Reblet" },
  alternates: { canonical: "https://www.reblet.com/jobs/roles" },
};

export default async function RolesPage() {
  const links = await roleLinks();
  const intern = (l: { href: string }) => l.href.endsWith("-internships");
  return (
    <ListHub
      path="/jobs/roles"
      title={title}
      intro="Every open job on Reblet, sorted by the kind of work. A job can be in more than one list."
      groups={[
        { title: "Jobs", links: links.filter((l) => !intern(l)) },
        { title: "Internships", links: links.filter(intern) },
      ]}
    />
  );
}
