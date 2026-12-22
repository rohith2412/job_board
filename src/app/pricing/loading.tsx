export default function PricingLoading() {
  return (
    <main className="black-main flex min-h-[calc(100svh-var(--header-h))] items-center justify-center bg-white px-4 py-10 sm:px-6 dark:bg-black" aria-busy="true">
      <div className="h-[600px] w-full max-w-[480px] animate-pulse bg-gray-100 dark:bg-white/10" />
    </main>
  );
}
