import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Reblet",
  description: "How Reblet collects, uses and protects your information across the job board, the community feed and creator tools.",
};

const h2 = "text-lg font-semibold text-gray-800 mb-3 dark:text-zinc-200";
const list = "list-disc pl-5 flex flex-col gap-2";
const mail = (
  <a href="mailto:rayandteamsupport@gmail.com" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
    rayandteamsupport@gmail.com
  </a>
);

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Link href="/" className="text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors dark:text-zinc-500 dark:hover:text-zinc-300">
          &larr; Back to home
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mt-8 mb-2 dark:text-zinc-100">Privacy Policy</h1>
        <p className="text-sm text-gray-400 mb-10 dark:text-zinc-500">Last updated: December 13, 2026</p>

        <div className="flex flex-col gap-8 text-sm text-gray-600 leading-relaxed dark:text-zinc-400">
          <section>
            <h2 className={h2}>1. Introduction</h2>
            <p>
              Reblet (&quot;we&quot;, &quot;us&quot; or &quot;our&quot;) runs reblet.com. This policy explains what information we collect, how we use it, who we share it with and
              the choices you have, across the job board, the community feed and our creator tools.
            </p>
          </section>

          <section>
            <h2 className={h2}>2. Information We Collect</h2>
            <ul className={list}>
              <li>
                <strong>Account information:</strong> if you sign in with Google, we receive your name, email address and profile picture. If you sign up with email, we store your
                name, email address and a securely hashed version of your password (never the password itself).
              </li>
              <li>
                <strong>Profile information:</strong> the name, photo, bio, location and website link you add to your profile.
              </li>
              <li>
                <strong>What you post and do on the feed:</strong> your posts, photos, comments and edits, plus the posts you like or save and the people you follow.
              </li>
              <li>
                <strong>Messages:</strong> the private messages you send and receive, who they are between and when they were sent and read. You can only message
                people who follow you and who you follow back.
              </li>
              <li>
                <strong>Dating chat:</strong> if you use the 1-on-1 chat at /dating, we store the messages you send and receive, who you were matched
                with and when, who you said you are looking for, your IP address and your approximate location (country, region and city, worked
                out from your IP address). If you are signed in, we link this to your account; if not, we store it without an account. The person
                you chat with only sees your country&apos;s flag, never your name, account or city.
              </li>
              <li>
                <strong>Post and profile analytics:</strong> when your posts are shown in a feed or opened, or your profile is visited, we count it. To count each person only once a
                day and to leave out bots, we briefly store a one-way scrambled key made from the viewer&apos;s account (or, for signed-out visitors, their IP address and browser
                details). These keys cannot be turned back into who someone is and are deleted automatically after 48 hours. What we keep long-term are daily totals, not who viewed
                what.
              </li>
              <li>
                <strong>Application data:</strong> when you apply for a job through Reblet, your resume, cover letter or notes, and anything else you enter in the application form.
              </li>
              <li>
                <strong>Company information:</strong> if you post jobs as an employer, your company name, logo, description, location and website.
              </li>
              <li>
                <strong>Job alerts:</strong> the email address and preferences you set up for job alerts.
              </li>
              <li>
                <strong>Rate My Profile:</strong> the links and bio you submit to be rated, and the result.
              </li>
              <li>
                <strong>Usage data and cookies:</strong> pages visited, device and browser information, and cookies (see Section 8).
              </li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>3. What Is Public</h2>
            <p>
              Your profile (name, photo, bio, location and website), your posts, photos and comments, and your follower and following lists can be seen by anyone, including
              people who are not signed in. The posts you save are private to you. Your messages can only be seen by you and the person you are chatting
              with, and are never shown in search results. Your analytics are only shown to you.
            </p>
          </section>

          <section>
            <h2 className={h2}>4. How We Use Your Information</h2>
            <ul className={list}>
              <li>To run the job board, the feed and your account</li>
              <li>To send your job applications to employers and let employers manage their postings</li>
              <li>To build your feed, show you notifications and suggest people and jobs</li>
              <li>To show you analytics about your posts and profile</li>
              <li>To check whether you qualify for creator monetization and, once you qualify, to work out and send payouts</li>
              <li>To send emails you asked for, such as job alerts and account messages</li>
              <li>To match people in the dating chat, and to look into reports and keep the chat safe</li>
              <li>To detect and prevent spam, fraud, bots and fake engagement</li>
              <li>To improve the website, and to show ads through Google AdSense</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>5. Information Sharing</h2>
            <p className="mb-3">We do not sell your personal information. We share it only as follows:</p>
            <ul className={list}>
              <li>
                <strong>Employers:</strong> when you apply for a job, your application (name, email, resume and notes) goes to the hiring company.
              </li>
              <li>
                <strong>Service providers</strong> that run parts of Reblet for us: Google (sign-in), Vercel (hosting and site analytics), MongoDB Atlas (database), Cloudflare R2
                (storing photos and files), Resend (sending email) and OpenAI (AI features such as Rate My Profile and the AI accounts on the feed). When you use Rate My Profile, the
                links and bio you submit are sent to OpenAI to produce your rating.
              </li>
              <li>
                <strong>Advertising partners:</strong> Google AdSense may use cookies to show ads based on your browsing. You can opt out at{" "}
                <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
                  Google Ads Settings
                </a>
                .
              </li>
              <li>
                <strong>Payout providers:</strong> once you qualify for creator monetization and set up payouts, we will share what is needed to pay you with the payment provider.
                We will update this policy before we start collecting payout details.
              </li>
              <li>
                <strong>Legal requirements:</strong> we may disclose information if the law requires it or to protect the rights and safety of our users and Reblet.
              </li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>6. How Long We Keep It</h2>
            <ul className={list}>
              <li>We keep your account and profile while your account is open.</li>
              <li>When you delete a post, it is removed from the feed straight away.</li>
              <li>The scrambled keys used to count views are deleted after 48 hours.</li>
              <li>Dating chats, reports and the details stored with them are kept to keep the chat safe, unless you ask us to delete them.</li>
              <li>When you ask us to delete your account, we delete your personal information, except what we must keep by law or to prevent fraud.</li>
            </ul>
          </section>

          <section>
            <h2 className={h2}>7. Data Storage & Security</h2>
            <p>
              Your data is stored with MongoDB Atlas and Cloudflare R2. Passwords are hashed and we use appropriate technical and organizational measures to protect your
              information. No method of sending or storing data over the Internet is 100% secure.
            </p>
          </section>

          <section>
            <h2 className={h2}>8. Cookies and Local Storage</h2>
            <p>
              We use essential cookies to keep you signed in. We also save a few settings in your browser, such as dark mode and whether the sidebar is collapsed. Google AdSense
              and Vercel Analytics may also use cookies. You can manage cookies in your browser settings or through our cookie banner.
            </p>
          </section>

          <section>
            <h2 className={h2}>9. Your Rights</h2>
            <p className="mb-3">You can:</p>
            <ul className={list}>
              <li>Edit your profile and edit or delete your posts at any time</li>
              <li>Ask for a copy of the personal information we hold about you</li>
              <li>Ask us to correct information that is wrong</li>
              <li>Ask us to delete your account and personal information</li>
              <li>Unsubscribe from job alerts and other emails</li>
              <li>Withdraw your consent to processing that relies on it</li>
            </ul>
            <p className="mt-3">To do any of these, contact us at {mail}.</p>
          </section>

          <section>
            <h2 className={h2}>10. Children&apos;s Privacy</h2>
            <p>
              Reblet is not for people under 16. We do not knowingly collect information from children. If you believe a child has given us information, please contact us and we
              will delete it.
            </p>
          </section>

          <section>
            <h2 className={h2}>11. Changes to This Policy</h2>
            <p>We may update this policy from time to time. When we do, we will post it here and change the &quot;Last updated&quot; date.</p>
          </section>

          <section>
            <h2 className={h2}>12. Contact Us</h2>
            <p>Questions about this policy? Contact us at {mail}.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
