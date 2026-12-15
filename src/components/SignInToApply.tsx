"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import JobsSignInWall from "./JobsSignInWall";

// Wraps a job's Apply button. Signed out, tapping it asks you to sign in first (naming the job) instead of leaving
// for the company's site. The page itself stays public and cached; who's signed in is only known here, in the browser.
export default function SignInToApply({ job, children }: { job: { title: string; company: string }; children: React.ReactNode }) {
  const { status } = useSession();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div
        className="contents"
        onClickCapture={(e) => {
          if (status !== "unauthenticated") return;
          e.preventDefault();
          e.stopPropagation();
          setAsking(true);
        }}
      >
        {children}
      </div>
      {asking && <JobsSignInWall job={job} onClose={() => setAsking(false)} />}
    </>
  );
}
