import { Geist } from "next/font/google";

// The look the landing page and the sign-in page share: sharp boxes on thin lines, and one font for headings and numbers.
export const display = Geist({ subsets: ["latin"], display: "swap" });

// The big headline. On a wide screen it and the line under it are as tall as two rows of the logo square.
export const HEADLINE = `${display.className} -ml-[0.04em] whitespace-nowrap text-[min(11vw,46px)] font-semibold leading-[0.98] tracking-[-0.055em] text-gray-900 md:text-[40px] lg:text-[62px] xl:text-[88px] dark:text-white`;

// The outer line of a box, and one cell inside it with its lines to the right and below.
export const FRAME = "ring-1 ring-gray-900/15 dark:ring-white/20";
export const CELL = "bg-white shadow-[inset_-1px_-1px_0_rgba(17,24,39,0.09)] dark:bg-black dark:shadow-[inset_-1px_-1px_0_rgba(255,255,255,0.09)]";
