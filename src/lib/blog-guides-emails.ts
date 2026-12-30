// Guides about emailing employers: finding the right address, what to write, and when to follow up. They lead people to
// the hiring emails (/pricing) once those are on sale: a line holding only [[emails]] is where that box goes.
// The counts are our own, from the open jobs and the shared company inboxes on 23 December 2026. No address is ever named.
import type { BlogPost } from "./blog";
import { moreEmailGuides } from "./blog-guides-emails-more";

export type EmailGuide = Omit<BlogPost, "date" | "readTime">;

const first: EmailGuide[] = [
  {
    slug: "how-to-find-hr-email-address-of-a-company",
    title: "How to Find the HR Email Address of Any Company (9 Ways, Easiest First)",
    seoTitle: "How to Find a Company's HR Email Address: 9 Ways",
    description:
      "Nine ways to find a company's HR or recruiting email for a job application, in the order to try them, plus how to check an address before you send.",
    keywords: ["how to find hr email address", "hr email address", "company hr email", "find recruiter email", "hr contact for job application", "company careers email"],
    faqs: [
      {
        q: "What is the usual HR email address of a company?",
        a: "There isn't one standard. In our count of 289 shared company inboxes, careers@ was the most common (43), followed by recruiting@ and info@ (28 each), jobs@ (25), then hr@ and talent@ (19 each). So hr@ is a reasonable guess, but careers@ is more than twice as likely.",
      },
      {
        q: "Can I guess a company's HR email?",
        a: "You can, but check it before you rely on it. A wrong guess either bounces or, worse, lands in an inbox nobody reads and tells you nothing. Look for the address written on the company's own site or in one of its job posts first.",
      },
      {
        q: "Is it okay to email HR directly instead of applying online?",
        a: "It's fine if the job post gives an email or asks you to use it. If the post has an application form, fill in the form first and then send a short email that mentions you've applied. Many companies can't consider someone who isn't in their hiring system.",
      },
      {
        q: "What if I can't find any HR email?",
        a: "That's normal: only about 1 in 23 of the open jobs we track gives an email at all. Apply through the form, then look for a person on the team on LinkedIn, or ask someone you know at the company for a referral.",
      },
    ],
    content: `Most job posts don't tell you who to email. On 23 December 2026 we counted: of 49,315 open jobs on Reblet, 2,155 gave an email address in the post. That's 4.4%, or about 1 in 23.

So if you've looked at a job post and found no contact, you haven't missed anything. You need to look somewhere else. Here are nine places, ordered so the quick and reliable ones come first.

## 1. Read the whole job post, including the end

Emails hide at the bottom, after the benefits and the legal text, where most people stop reading. Look for lines like "questions about this role", "send your CV to" or "contact".

Press Ctrl+F (Cmd+F on a Mac) and search for **@**. It takes two seconds and finds every address on the page.

Read the sentence around the address before using it. Many posts list an email only for people who need an accommodation because of a disability. That inbox isn't for applications, and writing to it for anything else slows down people who need it.

## 2. Check the company's other job posts

The role you want may not name a contact, but another one at the same company might. Recruiters often look after a whole department, so an address on a similar role is usually the right one.

You can see every open role a company has on its page in our [company list](/companies).

## 3. Open the careers page and scroll to the footer

Company career pages often have a general address for people who don't see a matching role. Look for headings like "Don't see a fit?", "Join our talent community" or "Get in touch".

## 4. Try the contact, about, press and privacy pages

- **Contact page:** may list a separate line for jobs.
- **About or team page:** smaller companies often list the person who runs hiring, sometimes with an address.
- **Press page:** shows how the company writes its addresses, which helps with step 8.
- **Privacy notice for applicants:** companies in Europe usually publish one, and it often names an address for applicants.

## 5. Search the web with the company's domain

Search engines can find addresses on pages you'd never click through to. Try these, with the real domain in place of company.com:

- "@company.com" careers
- "@company.com" recruiting OR recruiter
- site:company.com "send your resume"
- site:company.com "send your CV"

Results can be old. An address from a 2019 event page may not work any more.

## 6. Look for the recruiter on LinkedIn

Search the company's name with "recruiter", "talent acquisition" or "people". Some recruiters put an email in their profile's About section or in posts about open roles. If they've written it there, they expect to be contacted about jobs.

If there's no address, a short connection note works too. Our guide to [asking for a referral](/blog/how-to-ask-for-a-referral-linkedin-email-templates) has messages you can adapt.

## 7. Ask

This is underrated. Call the main number or write to the general inbox and say:

> Hello, I'm applying for the [role] position and would like to send a short note to the person handling it. Could you tell me the best email address to use?

At a small company this often gets you a name as well.

## 8. Work out the pattern, carefully

If you know a person's name and have seen another address at the company, you can often work out theirs. Among the named contacts we found in job posts:

| How the address is written | Share |
| --- | --- |
| One word, such as a first name or jsmith | 42% |
| first.last | 39% |
| Initial and last name with a dot, such as j.smith | 10% |
| Anything else | 8% |

No pattern covers even half, which is why a blind guess is wrong more often than it's right. Copy the pattern from a real address at the same company, not from a list of "common formats".

## 9. Use a list that's already been checked

Doing the steps above for one company takes 10 to 15 minutes. For forty companies, that's a full working day before you've written a word.

[[emails]]

## How to check an address before you send

1. **Does the domain match the company's site?** An address at a free mail service or a lookalike domain is a warning sign. Our guide on [telling whether a recruiter's email is real](/blog/is-this-recruiter-email-real-how-to-check) covers this in detail.
2. **Where did it come from?** The company's own site or job post is best. A random contact database is the weakest source.
3. **How old is the page?** People change jobs. Shared inboxes last longer than personal ones.
4. **What is it for?** Don't send applications to support@, press@, privacy@ or an accommodation inbox.

If your email bounces, read the bounce message. "Address not found" means it's wrong. "Mailbox full" or "try again later" means it exists and you can resend tomorrow.

## What to do once you have it

Send one email, to one address, about one role. Don't copy six people at the company in the hope that one replies: they'll see each other's names, and each will assume another is handling it.

Keep it under 150 words, attach your resume as a PDF and put the job title in the subject. For the exact wording, see [how to write an email to HR for a job](/blog/how-to-write-email-to-hr-for-job-application) and our [subject line examples](/blog/job-application-email-subject-line-examples).

## The short version

Search the post for @, check the company's other posts and careers page, search the web with its domain, and only then try to work out the pattern. Check the domain before you send, and apply through the form as well if there is one.`,
  },
  {
    slug: "careers-jobs-or-hr-email-which-inbox-companies-use",
    title: "careers@, jobs@ or hr@? We Counted 289 Company Inboxes to See Which Companies Really Use",
    seoTitle: "careers@, jobs@ or hr@? What 289 Company Inboxes Show",
    description:
      "We counted 289 shared company inboxes. careers@ is the most common, ahead of recruiting@ and jobs@. See the full table, and which inbox to write to.",
    keywords: ["careers email address", "careers@ email", "jobs@ email", "hr@ email", "recruiting email address", "company careers inbox"],
    faqs: [
      {
        q: "Is careers@ or jobs@ more common?",
        a: "careers@, by a clear margin. In our count of 289 company inboxes, 43 were careers@ and 25 were jobs@. Another 4 used career@ without the s.",
      },
      {
        q: "Does anyone read careers@ emails?",
        a: "It depends on the company. An address a company prints on its own careers page or in a current job post is there because someone looks after it. An address you guessed may not exist, or may forward to nobody. That's why where you found it matters more than what it's called.",
      },
      {
        q: "Should I send my resume to info@?",
        a: "Only if it's a small company and you can't find anything better. Ask in the first line for your message to be passed to whoever handles hiring, and name the role.",
      },
      {
        q: "What does bewerbung@ mean?",
        a: "Bewerbung is German for application. bewerbung@, karriere@ (career) and personal@ (staff) are the usual hiring inboxes at German-speaking companies.",
      },
    ],
    content: `Every guide to finding a hiring contact tells you to "try hr@ or careers@". We wanted to know which one companies really use, so we counted.

We looked at 289 shared inboxes that companies publish for applicants or general contact, in 20 industries. These are team inboxes, not people's own addresses. Here is what comes before the @.

## The results

| Inbox | Companies | Share of 289 |
| --- | --- | --- |
| careers@ | 43 | 14.9% |
| recruiting@ | 28 | 9.7% |
| info@ | 28 | 9.7% |
| jobs@ | 25 | 8.7% |
| hr@ | 19 | 6.6% |
| talent@ | 19 | 6.6% |
| recruitment@ | 10 | 3.5% |
| bewerbung@ | 8 | 2.8% |
| contact@ | 7 | 2.4% |
| hello@ | 7 | 2.4% |
| karriere@ | 7 | 2.4% |
| people@ | 7 | 2.4% |
| recruitingops@ | 6 | 2.1% |
| personal@ | 5 | 1.7% |
| recruit@ | 4 | 1.4% |
| career@ | 4 | 1.4% |
| internships@ | 3 | 1.0% |

The rest, about one in five, used something that appears only once or twice: a department name, a city, a brand, or a word in another language.

## What this tells you

**careers@ is the best single guess, and still a poor one.** Even the winner covers only 15% of companies. If you guess careers@ for every company on your list, you'll be wrong about six times out of seven.

**The five obvious names together cover less than half.** Add up careers@, recruiting@, jobs@, hr@ and talent@ and you reach 134 of 289, or 46%.

**hr@ is less common than people think.** It's the address most guides suggest first, and it comes joint fifth. HR teams handle payroll, leave and complaints as well as hiring, so many companies keep applicants in a separate inbox.

**Language matters.** bewerbung@, karriere@ and personal@ add up to 20 inboxes, all at companies that hire in German. If you're applying in Germany, Austria or Switzerland, check the local-language careers page before trying careers@. Our list of [jobs in Germany](/jobs/in/germany) is a good place to start.

## What each inbox is usually for

### careers@, jobs@, recruiting@ and talent@

Read by the hiring team, or by whoever is on duty that week. Your email gets sorted by role, so the job title has to be in the subject line. Without it, someone must open the email to know where it belongs.

### hr@ and people@

Broader. At a company of 30, hr@ is probably one person who does everything. At a company of 3,000 it may be for employees only. Say in the first sentence that you're writing about an open role.

### info@, contact@ and hello@

The front desk. Nobody there is hiring you, so your aim is to be forwarded. Make that easy:

> Hello, I'm writing about the [role] position on your careers page. Could you please pass this to the person handling it? My resume is attached and a short summary is below. Thank you for your help.

### internships@ and early careers inboxes

If one exists, use it. It goes to the team that runs the intern programme, and they expect questions from students. See [open internships](/jobs/internships) for roles to write about.

### Inboxes to leave alone

- **accommodations@** and similar are for applicants who need an adjustment because of a disability.
- **privacy@** and **legal@** deal with data requests and contracts.
- **support@** and **sales@** serve customers, so an application there rarely reaches the hiring team.
- **press@** is for journalists.

[[emails]]

## Shared inbox or a named person?

When a job post gives an email, it's close to an even split. Of the 2,155 open jobs we found with an email in the post, 1,098 named a person and 1,034 gave a hiring inbox. (One large employer wrote 403 of those posts, so take the split as rough.)

| | Shared inbox | Named person |
| --- | --- | --- |
| Will it still work in six months? | Usually | Less certain, people move |
| Who reads it? | Whoever is on duty | That person |
| Chance of a personal reply | Lower | Higher |
| Best use | Applications | Short questions, follow-ups |

If the post gives you a name, use it. If you have both, apply through the shared inbox or form and send the person a two-line note saying you've done so.

## How to write to a shared inbox

1. **Put the role and your name in the subject.** "Data Analyst application: Maya Chen" can be sorted without being opened.
2. **Add the job ID** if the post has one. Large companies can have five roles with the same title.
3. **Don't write "Dear Sir/Madam".** "Hello [Company] hiring team" is friendlier and just as safe.
4. **Send one email per role.** One message asking about three jobs belongs to three people, so nobody takes it.
5. **Attach a PDF named after you,** such as Maya-Chen-Resume.pdf. The person downloading it has forty files called resume.pdf.

There's a full template in [how to write an email to HR for a job](/blog/how-to-write-email-to-hr-for-job-application).

## How we counted

The 289 inboxes come from what companies publish themselves, on their own sites and in their job posts. We kept only shared inboxes and left out people's own addresses. The mix leans towards software companies, which make up 65 of the 289, followed by finance and insurance (27) and health and wellness (26). A list with more restaurants or building firms would probably show more info@.

We don't show any address here, only the totals. The count was made on 23 December 2026.`,
  },
  {
    slug: "how-to-write-email-to-hr-for-job-application",
    title: "How to Write an Email to HR for a Job Application (Format and 6 Samples)",
    seoTitle: "Email to HR for a Job Application: Format and 6 Samples",
    description:
      "The format of a good job application email, line by line, with six samples to copy: with a resume, as a fresher, for a career change, with no open role, and more.",
    keywords: ["email to hr for job", "job application email", "how to write email to hr for job", "job application email sample", "email to send resume to hr", "mail to hr for job for freshers"],
    faqs: [
      {
        q: "How long should a job application email be?",
        a: "Between 80 and 150 words. The email's job is to get your resume opened. If you're also sending a cover letter, attach it and keep the email even shorter.",
      },
      {
        q: "Should I paste my cover letter in the email or attach it?",
        a: "If the post asks for a cover letter, attach it as a PDF and write a short email. If it doesn't, the email itself does the job of a cover letter and you don't need a separate one.",
      },
      {
        q: "How do I address the email if I don't know the name?",
        a: "\"Hello [Company] hiring team\" works everywhere. Avoid \"To whom it may concern\" and \"Dear Sir/Madam\", which sound dated and can be wrong about the reader.",
      },
      {
        q: "What file format should my resume be in?",
        a: "PDF, unless the post asks for Word. It looks the same on every device. Keep the file under 2 MB and put your name in the file name.",
      },
      {
        q: "When is the best time to send a job application email?",
        a: "Soon after the job is posted matters far more than the hour. If you want a rule, send it on a weekday morning in the company's time zone, so it isn't buried under a night of other mail.",
      },
    ],
    content: `A job application email has one job: to get your resume opened by the right person. It isn't your life story, and it isn't a second cover letter.

This guide gives you the format, then six samples for different situations. Change the parts in [brackets] and take out anything that doesn't fit.

## The format, line by line

1. **Subject:** the job title, the word application and your name.
2. **Greeting:** the person's name if you have it, or "Hello [Company] hiring team".
3. **First line:** which role you're applying for and where you saw it.
4. **Proof:** one or two sentences with your most relevant result. Use a number if you have one.
5. **Why them:** one sentence that couldn't be sent to another company.
6. **Close:** what's attached, and when you can talk.
7. **Signature:** full name, phone number with country code, and one link.

That's about 120 words. On a phone, it fits on one or two screens.

## Sample 1: The standard application

> **Subject:** Marketing Analyst application: Daniel Okafor
>
> Hello [Company] hiring team,
>
> I'm applying for the Marketing Analyst role (job ID [12345]) on your careers page.
>
> For the last two years I've run weekly reporting for a retail brand with 40 stores. Last spring I found that a third of our ad budget was going to customers who would have bought anyway, and moving it raised new customers by 18%.
>
> Your post mentions building the reporting from scratch. I've done that once and would enjoy doing it again.
>
> My resume is attached. I'm free most afternoons this week and next.
>
> Daniel Okafor
> +1 555 010 0199 | [portfolio link]

Why it works: the reader knows the role after one line and has a reason to open the resume after two.

## Sample 2: As a fresher or new graduate

You don't have work results yet, so use a project, a course or a part-time job, and say what came of it.

> **Subject:** Junior Accountant application: Aisha Rahman
>
> Hello [Name],
>
> I'm applying for the Junior Accountant role. I finished my accounting degree at [University] in June.
>
> In my final year I kept the books for our student union, with about 200 transactions a month, and closed every month on time. I also found a duplicate payment that had been missed for two terms.
>
> I'd like to start at a firm where I'd see different clients early on, which is what your graduate page describes.
>
> My resume and transcript are attached. I can start right away.
>
> Aisha Rahman
> [phone] | [LinkedIn]

See our [new grad jobs](/jobs/new-grad) for roles that expect no experience.

## Sample 3: You already applied through the form

Use this when you've filled in the form and then found a contact. Say so at once, so they can find you in the system.

> **Subject:** Applied today: Support Engineer, Tomas Silva
>
> Hi [Name],
>
> I applied for the Support Engineer role on your site this morning and wanted to send a short note as well.
>
> I've spent three years answering technical tickets for a payments product, about 30 a day, and wrote the help pages that cut repeat questions by a quarter.
>
> My resume is attached in case it's easier than looking it up. Happy to answer anything.
>
> Tomas Silva
> [phone]

## Sample 4: Changing careers

Say the change plainly, then connect the old work to the new. Don't apologise for it.

> **Subject:** Project Coordinator application: Priya Nair (former teacher)
>
> Hello [Name],
>
> I'm applying for the Project Coordinator role. I've been a secondary school teacher for six years and I'm moving into project work.
>
> The overlap is larger than it sounds. Last year I ran a trip for 90 students with 12 staff, four suppliers and a fixed budget, and it finished on time and under cost. I also completed the [certificate] in October.
>
> Your team works with schools, so I'd already know the people you're planning for.
>
> My resume is attached, and I'm free after 3 pm on weekdays.
>
> Priya Nair
> [phone]

## Sample 5: No open role

Only write this when you can say something specific. "Do you have any openings?" gives the reader nothing to act on.

> **Subject:** Warehouse supervisor, moving to [City] in March
>
> Hello [Company] team,
>
> I'm moving to [City] in March and would like to work for you. I don't see a supervisor role open now, so I'm writing in case one is coming.
>
> I've led a night shift of 14 people for four years, and we've had no lost-time injuries since 2024.
>
> If it's useful, I'll send references. If there's someone better to write to, I'd be grateful for the name.
>
> Marek Nowak
> [phone]

## Sample 6: Someone referred you

The name is the most useful thing in the email, so it goes in the subject. Ask the person first.

> **Subject:** Referred by [Colleague]: Nurse Manager role, Grace Kim
>
> Hello [Name],
>
> [Colleague] from the surgical ward suggested I write to you about the Nurse Manager role.
>
> I've been a charge nurse for five years on a 28-bed unit and trained 11 new nurses, nine of whom are still there.
>
> My resume and licence details are attached. I'm off on Tuesdays and Thursdays if you'd like to talk.
>
> Grace Kim
> [phone]

[[emails]]

## Mistakes that get emails ignored

- **No job title in the subject.** Shared inboxes are sorted by role. "Resume" or "Job application" can't be sorted.
- **"Please find attached my resume for your kind perusal" and nothing else.** It gives no reason to open the file.
- **The wrong company name.** It happens when you reuse an email. Read the draft once looking only for names.
- **Everyone in the To line.** If you're writing to several companies, send separate emails. Never put them all in one.
- **Links instead of a resume.** A link to a private file that asks for permission is the end of it. Attach the PDF.
- **An address like coolguy1998@.** Set up a free one with your name.

## Before you press send

1. Is the job title in the subject?
2. Is the resume attached, and is it the right version?
3. Is the company's name right everywhere?
4. Does the phone number have a country code?
5. Did you send it to yourself first and open it on your phone?

The fifth takes a minute and catches most of the others.

## After you send it

Write down the date, the role and the address you used. A simple [job tracker](/tracker) is enough. If you hear nothing in a week, send one follow-up: we have [templates for that](/blog/follow-up-email-after-job-application-no-response) too.

If you don't have an address yet, start with [how to find a company's HR email](/blog/how-to-find-hr-email-address-of-a-company).`,
  },
  {
    slug: "job-application-email-subject-line-examples",
    title: "Job Application Email Subject Lines: 45 Examples and the One Rule Behind Them",
    seoTitle: "45 Job Application Email Subject Line Examples",
    description:
      "45 subject lines for job applications, cold emails, follow-ups, referrals and thank-you notes, with what to put first so it still reads well on a phone.",
    keywords: ["email subject line for job application", "subject line for job application", "subject for sending resume", "subject line for sending resume", "follow up email subject line", "cold email subject line recruiter"],
    faqs: [
      {
        q: "What is a good subject line for a job application email?",
        a: "The job title, the word application, and your name: \"Data Analyst application: Maya Chen\". Add the job ID if the post has one. If the post tells you what to write, use exactly that instead.",
      },
      {
        q: "How long should the subject line be?",
        a: "Aim for under 50 characters and put the job title in the first 30. Phones cut long subjects off, and how much they show differs by phone and app.",
      },
      {
        q: "Should I write \"urgent\" or use capitals?",
        a: "No. It isn't urgent for the reader, capitals look like spam, and both make people less likely to open the email.",
      },
      {
        q: "Can I leave the subject empty?",
        a: "Never. An empty subject looks like spam or a mistake, and the reader can't find your email again later by searching.",
      },
    ],
    content: `The person reading your email has a full inbox and is deciding what to open. The subject line is all they see.

There's one rule behind every good one: **the reader should know which role it's about and who you are without opening it.**

That's it. You don't need to be clever. Clever subject lines work for shops selling shoes. Someone hiring wants to sort their mail.

## The formula

**[Job title] application: [Your name]**

Add the job ID if there is one: **[Job title] ([ID]) application: [Your name]**

If the job post says what to write in the subject, copy it exactly, even if it looks odd. Their mail may be sorted automatically by that text, and following it is also the first instruction they've given you.

## Put the job title first

Phones cut subject lines off, often after 30 to 40 characters. Compare what's left of these two:

| Full subject | What a phone may show |
| --- | --- |
| Application from Daniel Okafor for the position of Marketing Analyst | Application from Daniel Okafor for |
| Marketing Analyst application: Daniel Okafor | Marketing Analyst application: Dani |

The second still tells the reader what they need.

## Applying for an open role

1. Data Analyst application: Maya Chen
2. Data Analyst (ID 4471) application: Maya Chen
3. Application: Registered Nurse, night shift, Grace Kim
4. Junior Accountant application: Aisha Rahman, available now
5. Backend Engineer application: Leo Park, 4 years in Go
6. Store Manager, Leeds: application from Sam Hughes
7. Electrician application: Jan de Vries, certified, own van
8. Part-time Barista application: Ella Moss, free weekends
9. Applied today: Support Engineer, Tomas Silva
10. Marketing Analyst application and portfolio: Daniel Okafor

Numbers 5 and 7 add one fact that answers the first question the reader would ask. Add one if you have a strong one, and never more than one.

## As a student or new graduate

11. Software Intern application: Ravi Shah, graduating 2028
12. Summer 2027 internship: Lina Haddad, mechanical engineering
13. Graduate Analyst application: Tom Reid, economics, June 2026
14. Working student application: Jonas Weber, 20 hours a week
15. Co-op application (Fall 2027): Emily Tran, 8 months
16. Internship question: do you take second-year students?

For internships, the graduation year or term matters more than your university. It tells the reader whether you're eligible.

## Cold emails, with no open role

17. Warehouse supervisor, moving to Austin in March
18. Idea for your onboarding emails, from a UX writer
19. Pastry chef looking for a kitchen like yours
20. Question about your data team
21. I fixed a similar problem at [Company]
22. Your talk on battery testing, and a question
23. Do you expect to hire physiotherapists this spring?
24. 6 years in customs clearance, looking in Rotterdam

These say who you are or what you want. Never use "Opportunity" or "Quick question" alone: both are used so often by people selling things that readers skip them.

There are full emails to go with these in our [cold email templates](/blog/cold-email-to-recruiter-templates).

## When someone referred you

25. Referred by Anna Lind: Product Designer role
26. Anna Lind suggested I write (Product Designer)
27. Introduction from Anna Lind: Chris Obi, designer
28. Following up on Anna's introduction

The shared name goes first. It's the reason the email gets opened.

[[emails]]

## Following up

29. Following up: Data Analyst application, Maya Chen
30. Re: Data Analyst application: Maya Chen
31. Data Analyst application, sent 4 December
32. Checking in on the Data Analyst role
33. Still interested: Data Analyst, Maya Chen
34. Is the Data Analyst role still open?

The best follow-up is a reply to your own first email (number 30), because your first message and resume are right there. Don't type "Re:" by hand on a new email to make it look like a reply. People notice, and it starts things off with a trick. For timing and wording, see [how to follow up after no response](/blog/follow-up-email-after-job-application-no-response).

## After an interview

35. Thank you: Data Analyst interview today
36. Thanks for your time, and the answer to your SQL question
37. Great to meet you, Data Analyst interview
38. References for Maya Chen, Data Analyst
39. Availability for the second interview: Maya Chen

## Other common emails

40. Updated resume: Maya Chen, Data Analyst
41. Portfolio you asked for: Daniel Okafor
42. Reschedule request: interview on 14 January, Leo Park
43. Withdrawing my application: Data Analyst, Maya Chen
44. Accepting the offer: Data Analyst, Maya Chen
45. Question about the offer: Data Analyst, Maya Chen

## Subject lines to avoid

- **Resume** or **CV.** Whose, and for which job?
- **Job application.** The inbox holds two hundred of those.
- **Hardworking, motivated team player.** Everyone says it, so it says nothing.
- **URGENT** or **PLEASE READ.** It reads like spam.
- **Hi** or **Hello sir.** It could be anyone.
- **Your next superstar!** It asks the reader to take your word for it.
- **An empty subject.** Many people never open those.

## A quick test

Imagine the reader searching their inbox three weeks from now, trying to find you again. They'll type your name or the job title. If both are in the subject, they'll find you. If neither is, you're gone.

Now write the email itself: [how to write an email to HR for a job, with six samples](/blog/how-to-write-email-to-hr-for-job-application).`,
  },
  {
    slug: "cold-email-to-recruiter-templates",
    title: "Cold Emailing a Recruiter: 8 Templates, and When Not to Send One",
    seoTitle: "Cold Email to a Recruiter: 8 Templates That Get Read",
    description:
      "Eight cold email templates for recruiters and hiring teams, how to make each one specific in ten minutes, and the cases where a cold email is a waste of time.",
    keywords: ["cold email to recruiter", "cold email template for job", "how to cold email a recruiter", "cold email recruiter example", "reach out to recruiter email", "email to recruiter for job"],
    faqs: [
      {
        q: "Do cold emails to recruiters work?",
        a: "Sometimes, and mostly when they're specific. Be wary of exact percentages: most published reply rates measure recruiters or salespeople writing to other people, not job seekers writing to companies. Expect most emails to get no answer, and judge by whether you're getting some conversations out of a few dozen good ones.",
      },
      {
        q: "How many cold emails should I send a day?",
        a: "Three to five good ones. Each needs about ten minutes to make it specific. Fifty copies of the same text get worse results, and can get your address marked as spam.",
      },
      {
        q: "Is it legal to email a recruiter without permission?",
        a: "A single, personal message about working for a company is generally treated very differently from bulk advertising, but the rules on unwanted email differ by country. Write to addresses that were published for this purpose, send one person one message, and stop if they ask you to. This is general information, not legal advice.",
      },
      {
        q: "Should I email a recruiter or the hiring manager?",
        a: "The recruiter for questions about the process, the role or your application. The hiring manager when you have something specific to say about the team's work. If you only have one of them, use that one.",
      },
      {
        q: "Should I use AI to write cold emails?",
        a: "It's fine for checking grammar or making it shorter. If it writes the whole email, it tends to sound like everyone else's, which is the problem you're trying to solve. Write the specific sentence yourself.",
      },
    ],
    content: `A cold email is a message to someone who doesn't know you and hasn't asked to hear from you. It works when it saves the reader time, and fails when it asks them to do your thinking.

"Do you have any suitable openings for my profile?" is the second kind. The reader would have to open your resume, understand it, look through their roles and match them. They won't.

## When a cold email is worth sending

- You've found a specific role and have a contact for it.
- You've already applied, and you have one strong fact the form had no place for.
- The company is small, under about 200 people, where one person can say "let's talk".
- You're unusually well matched: same industry, same tool, same rare licence.

## When to skip it

- **The post says no emails or no calls.** Believe it.
- **It's a very large company with a formal process.** The recruiter can't move you forward outside the system. Ask for a [referral](/blog/how-to-ask-for-a-referral-linkedin-email-templates) instead.
- **You can't say why this company.** If the only answer is "I need a job", which is a fair reason, just apply. The email won't add anything.

## The ten-minute rule

Before writing, spend ten minutes finding one thing that's only true of this company or role. A line in the job post, a product change, a new office, a talk someone gave. That becomes your second sentence. If you can't find anything in ten minutes, move on to the next company.

## Template 1: You found a specific role

> **Subject:** [Job title]: [your strongest matching fact]
>
> Hi [Name],
>
> I saw the [job title] role, and one line stood out: "[short phrase from the post]". That's most of what I do now.
>
> At [Company] I [what you did], which [result with a number].
>
> Would it be useful to talk for 15 minutes, or should I apply through the site first? My resume is attached either way.
>
> [Your name]
> [phone] | [link]

The question at the end can be answered in three words, and that's why it gets answered.

## Template 2: You already applied

> **Subject:** Applied for [job title]: [Your name]
>
> Hi [Name],
>
> I applied for [job title] on [day]. One thing the form didn't ask about: [the fact, such as "I've worked with the exact system you're moving to, and did the same move last year"].
>
> No reply needed if you already have what you need. If it helps, I'm glad to explain how we did it.
>
> [Your name]

"No reply needed" isn't a trick. It lowers the cost of reading, and people often answer anyway.

## Template 3: No role is open

> **Subject:** [What you do], looking in [city or field]
>
> Hi [Name],
>
> I know you don't have a [job title] role open now. I'm writing because [the specific reason: they opened a second site, they won a contract, they started selling in your country].
>
> I've spent [time] doing [work], most recently [result].
>
> If this becomes a need in the next few months, may I write again in [month]?
>
> [Your name]

Asking to write again is easy to say yes to, and it gives you a reason for your next email.

## Template 4: Writing to a shared inbox

> **Subject:** [Job title] question from [Your name]
>
> Hello [Company] hiring team,
>
> Could you pass this to whoever is handling the [job title] role?
>
> I have [years] in [field] and [one fact that matches the post]. Before I apply, I have one question: [something the post leaves open, such as "is the role open to people outside Ontario?"].
>
> Thank you,
> [Your name]

Ask something real. A question whose answer is in the post shows you didn't read it.

[[emails]]

## Template 5: To an agency recruiter

Agency recruiters are paid when they place someone, so give them the facts they need to match you.

> **Subject:** [Job title] available from [date], [city]
>
> Hi [Name],
>
> I see you place [field] people in [city]. In short:
>
> Role: [what you want]
> Experience: [years, main tools or licences]
> Location: [city, remote or hybrid]
> Pay: [range]
> Available: [date]
> Right to work: [status]
>
> My resume is attached. If you have something that fits, I can talk any day after 4 pm.
>
> [Your name]

## Template 6: After an event or talk

> **Subject:** Your talk at [event], and a question
>
> Hi [Name],
>
> I was at your talk on [topic] on [day]. The part about [specific point] changed how I think about [thing].
>
> I do similar work at [Company], and I'm starting to look for my next role. Is your team one that will be hiring in [season]?
>
> [Your name]

## Template 7: You were laid off

Say it in one line and move on. It's common, and the reader isn't judging you.

> **Subject:** [Job title], available now: [Your name]
>
> Hi [Name],
>
> My team at [Company] was closed in [month], so I'm looking for a [job title] role and can start straight away.
>
> In [time] there I [best result]. My manager, [Name], is happy to talk to you about my work.
>
> I noticed your [job title] role. Is it still open?
>
> [Your name]

## Template 8: The follow-up

Send it once, five to seven working days later, as a reply to your first email.

> Hi [Name],
>
> I wanted to bring this back up in case it got buried. I'm still interested in the [job title] role, and I've since [anything new, such as finished a certificate or shipped a project].
>
> If the timing isn't right, no problem at all.
>
> [Your name]

After that, stop. Two emails is polite, three is pressure. There's more on timing in our [follow-up guide](/blog/follow-up-email-after-job-application-no-response).

## A before and after

**Before:** "Dear Sir/Madam, I am a hardworking and passionate individual seeking a challenging position in your esteemed organisation where I can utilise my skills. Please find attached my CV and consider me for any suitable vacancy."

**After:** "Hi Dana, your post for a payroll specialist mentions moving off spreadsheets. I did that move last year for 340 employees, with no missed payday. Is the role still open?"

The second is shorter, and it could only have been written by one person to one company. That's the whole method.

## Keep a record

Write down who you wrote to, when, and what they said. Our [job tracker](/tracker) is free. After 20 emails, look back: if nobody replied, change the first two sentences, not the number you send.

Still need the address? Start with [how to find a company's HR email](/blog/how-to-find-hr-email-address-of-a-company).`,
  },
];

// Written in one go, in the order people would need them. The time to read is worked out at 200 words a minute.
const DATE = "2026-12-23";
const minutes = (g: EmailGuide) => Math.max(1, Math.round([g.content, ...(g.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ").split(/\s+/).length / 200));

export const emailGuides: BlogPost[] = [...first, ...moreEmailGuides].map((g) => ({ ...g, date: DATE, readTime: `${minutes(g)} min read` }));

const SLUGS = new Set(emailGuides.map((g) => g.slug));
// The other guides on the same subject, for the foot of each one; none for any other post.
export const relatedEmailGuides = (slug: string): BlogPost[] => (SLUGS.has(slug) ? emailGuides.filter((g) => g.slug !== slug) : []);
