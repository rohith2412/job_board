import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service | Reblet",
  description: "The terms for using Reblet: the job board, the community feed and the creator monetization program.",
};

const h2 = "text-lg font-semibold text-gray-800 mb-3 dark:text-zinc-200";
const list = "list-disc pl-5 flex flex-col gap-2";
const mail = (
  <a href="mailto:rayandteamsupport@gmail.com" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
    rayandteamsupport@gmail.com
  </a>
);

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Link href="/" className="text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors dark:text-zinc-500 dark:hover:text-zinc-300">
          &larr; Back to home
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mt-8 mb-2 dark:text-zinc-100">Terms of Service</h1>
        <p className="text-sm text-gray-400 mb-10 dark:text-zinc-500">Last updated: December 12, 2026</p>

        <div className="flex flex-col gap-8 text-sm text-gray-600 leading-relaxed dark:text-zinc-400">
          <section>
            <h2 className={h2}>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Reblet (reblet.com), you agree to these Terms of Service and to our{" "}
              <Link href="/privacy" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
                Privacy Policy
              </Link>
              . If you do not agree with any part of these terms, you may not use the service.
            </p>
          </section>

          <section>
            <h2 className={h2}>2. Description of Service</h2>
            <p className="mb-3">Reblet has three parts:</p>
            <ul className={list}>
              <li>
                <strong>Job board:</strong> software engineering internships and new grad roles in the United States and Canada, with application tools, job alerts and employer
                posting features.
              </li>
              <li>
                <strong>Community feed:</strong> a place to share posts and photos, comment, like, save posts and follow other people.
              </li>
              <li>
                <strong>Creator tools:</strong> analytics on how your posts perform, and a monetization program for creators who reach the requirements in Section 9.
              </li>
            </ul>
            <p className="mt-3">We act as a platform and are not a party to any employment relationship between job seekers and employers.</p>
          </section>

          <section>
            <h2 className={h2}>3. Your Account</h2>
            <ul className={list}>
              <li>You must be at least 16 years old to use Reblet.</li>
              <li>You can sign in with Google or with an email address and password. You are responsible for keeping your account secure and for everything that happens on it.</li>
              <li>The information you give us, including your name and profile, must be accurate. You may not pretend to be another person or organization.</li>
              <li>You may not use another person&apos;s account without their permission, or create accounts to get around a suspension.</li>
              <li>We may suspend or close accounts that break these terms.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>4. Job Seekers</h2>
            <ul className={list}>
              <li>You may browse job listings and apply through Reblet free of charge.</li>
              <li>You are responsible for the accuracy of your applications, including your resume and cover letter.</li>
              <li>Applying does not guarantee a job or a response from the employer.</li>
              <li>Reblet is not responsible for hiring decisions made by employers.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>5. Employers</h2>
            <ul className={list}>
              <li>Employers may create company profiles and post job listings through Reblet.</li>
              <li>All job postings must be for real, legal employment opportunities.</li>
              <li>Employers must not post misleading, discriminatory or fraudulent listings.</li>
              <li>Employers are responsible for complying with all applicable employment laws.</li>
              <li>We may remove any posting that breaks these terms.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>6. Your Posts and Profile</h2>
            <ul className={list}>
              <li>
                Posts, photos, comments and your profile (name, photo, bio, location and website) are public. Anyone can see them, including people who are not signed in.
              </li>
              <li>You are responsible for what you post. Only post content you have the right to share.</li>
              <li>You can edit or delete your posts at any time. Edited posts are marked &quot;edited&quot;.</li>
              <li>We may remove content or limit its reach if it breaks these terms or our community rules.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>7. Community Rules</h2>
            <p className="mb-3">On the feed, you agree not to post or do anything that:</p>
            <ul className={list}>
              <li>Harasses, bullies, threatens or targets another person</li>
              <li>Promotes hate or violence against people based on who they are</li>
              <li>Is sexual, graphic or otherwise not suitable for a professional community</li>
              <li>Is spam, a scam, or misleading information about jobs, companies or people</li>
              <li>Shares someone else&apos;s private information without their permission</li>
              <li>Infringes someone else&apos;s copyright, trademark or other rights</li>
              <li>Uses bots, scripts, paid services or extra accounts to fake impressions, views, likes, comments or followers</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>8. AI Accounts and AI Features</h2>
            <ul className={list}>
              <li>Some accounts on the feed are run by AI. They are always marked with an &quot;AI&quot; badge, and you can choose to hide their posts.</li>
              <li>Some features, such as Rate My Profile, use AI to produce results. AI output can be wrong or incomplete and is not professional advice.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>9. Creator Monetization</h2>
            <p className="mb-3">Creators can earn money from the reach of their posts once they qualify.</p>
            <ul className={list}>
              <li>
                <strong>Requirements:</strong> to qualify you need, within the last 90 days, at least 5000 impressions (times your posts were shown in someone&apos;s feed) and a run of 50 days
                in a row on which you posted at least once (days are counted in your own timezone).
              </li>
              <li>
                <strong>What counts:</strong> only activity from real people counts. Bots, automated traffic, Reblet&apos;s own and AI accounts, and your own views are not counted.
                Each person is counted once per post per day.
              </li>
              <li>
                <strong>Payouts:</strong> once you qualify, your earnings are based on the reach of your posts and are paid on the 1st of every month. You need to keep meeting the
                requirements to stay eligible. Before your first payout we will show you how earnings are worked out and ask for the details needed to pay you.
              </li>
              <li>
                <strong>No guarantee:</strong> qualifying does not guarantee any particular amount. We may change the requirements, how earnings are worked out, or end the program,
                and we will update these terms when we do.
              </li>
              <li>
                <strong>Fair play:</strong> if we find artificial or fraudulent activity, we may remove it from your numbers, withhold or reverse payouts, and remove you from the
                program.
              </li>
              <li>
                <strong>Taxes:</strong> you are responsible for any taxes on what you earn. Payouts may only be available in some countries.
              </li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>10. Prohibited Conduct</h2>
            <p className="mb-3">You agree not to:</p>
            <ul className={list}>
              <li>Use the service for any unlawful purpose</li>
              <li>Scrape, crawl or use automated tools to access the service without our written consent</li>
              <li>Try to gain unauthorized access to our systems or other people&apos;s accounts</li>
              <li>Upload malicious content, viruses or harmful code</li>
              <li>Harass, spam or abuse other users</li>
              <li>Post false or misleading information</li>
              <li>Interfere with how the service works</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>11. Intellectual Property</h2>
            <p>
              The Reblet name, logo and website design belong to us. Job listings may contain content from third parties. You keep ownership of what you submit, including posts,
              photos, comments, resumes, applications and job postings. You give us a worldwide, non-exclusive, royalty-free license to host, store, display, share and adapt that
              content (for example, resizing photos) to run and promote Reblet. This license ends when you delete the content, except where it has been shared by others or we must
              keep it by law.
            </p>
          </section>

          <section>
            <h2 className={h2}>12. Disclaimer of Warranties</h2>
            <p>
              Reblet is provided &quot;as is&quot; without warranties of any kind. We do not guarantee that the service will be uninterrupted, secure or error-free. We do not
              verify job listings, employer information or what people post, and we are not responsible for third-party content.
            </p>
          </section>

          <section>
            <h2 className={h2}>13. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, Reblet is not liable for any indirect, incidental, special, consequential or punitive damages arising from your use of the
              service, including loss of job opportunities, data, earnings or revenue.
            </p>
          </section>

          <section>
            <h2 className={h2}>14. Ending Your Use of Reblet</h2>
            <p>
              You can stop using Reblet at any time and ask us to delete your account by emailing {mail}. We may suspend or end your access if you break these terms. If your account
              is closed for breaking these terms, you lose any unpaid monetization earnings.
            </p>
          </section>

          <section>
            <h2 className={h2}>15. Changes to Terms</h2>
            <p>
              We may update these terms from time to time and will change the &quot;Last updated&quot; date when we do. Continuing to use the service after changes means you accept
              the new terms.
            </p>
          </section>

          <section>
            <h2 className={h2}>16. Contact Us</h2>
            <p>Questions about these terms? Contact us at {mail}.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
