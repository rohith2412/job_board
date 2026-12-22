import type { Metadata } from "next";
import HomeBackground from "@/components/HomeBackground";
import LoginForm from "@/components/LoginForm";
import LogoSquare from "@/components/LogoSquare";
import { getHomeData } from "@/lib/home";

export const metadata: Metadata = { title: "Sign in | Reblet" };

// Laid out like the landing page's first screen: the words and a box of cells beside the logo square. Phones get the
// form alone.
export default async function LoginPage() {
  const { topLogos } = await getHomeData();
  return (
    <main className="relative isolate flex min-h-[calc(100svh-var(--header-h))] flex-col overflow-x-clip bg-white dark:bg-black">
      <HomeBackground />
      <div className="mx-auto grid w-full max-w-lg flex-1 content-start gap-x-8 px-4 py-8 sm:px-6 md:max-w-6xl md:grid-cols-[minmax(0,1fr)_320px] md:content-center md:py-14 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-x-14">
        <LoginForm />
        <LogoSquare logos={topLogos} className="max-w-[400px] max-md:hidden" />
      </div>
    </main>
  );
}
