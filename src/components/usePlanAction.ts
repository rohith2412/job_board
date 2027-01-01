"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { PLAN_PAGES, type PlanKey } from "@/lib/plan-pages";

// Asks the server to start paying or to open the plan's page, then goes where it says. Signed out: signs in
// first, then paying goes on with the plan they picked.
export function usePlanAction(what: PlanKey = "emails") {
  const { api, param, home, google } = PLAN_PAGES[what];
  const router = useRouter();
  const [moving, startMoving] = useTransition();
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");

  async function go(action: "checkout" | "portal", body: { plan?: string } = {}) {
    setProblem("");
    setAsking(true);
    try {
      const res = await fetch(`${api}/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const { url, error } = await res.json();
      if (res.status === 401) {
        const back = body.plan ? `/pricing?${param}=${body.plan}` : home;
        return google ? void signIn("google", { callbackUrl: back }) : router.push(`/login?callbackUrl=${encodeURIComponent(back)}`);
      }
      if (!res.ok || !url) return setProblem(error || "Something went wrong. Try again.");
      // Stripe's page is another site; ours need fresh rows from the server.
      if (!url.startsWith("/")) return window.location.assign(url);
      startMoving(() => {
        router.push(url);
        router.refresh();
      });
    } catch {
      setProblem("No connection. Nothing was charged. Try again.");
    } finally {
      setAsking(false);
    }
  }
  return { go, busy: asking || moving, problem };
}
