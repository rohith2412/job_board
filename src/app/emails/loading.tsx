const BLOCK = "animate-pulse bg-gray-100 dark:bg-white/10";

export default function HiringEmailsLoading() {
  return (
    <main className="black-main min-h-screen bg-white dark:bg-black">
      <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 sm:px-6 md:pt-12 lg:max-w-6xl" aria-busy="true">
        <div className={`h-11 w-64 md:h-[72px] md:w-[440px] ${BLOCK}`} />
        <div className={`mt-3 h-6 w-full max-w-md ${BLOCK}`} />
        <div className={`mt-8 h-[60px] w-full ${BLOCK}`} />
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={`mt-px h-24 w-full ${BLOCK}`} />
        ))}
      </div>
    </main>
  );
}
