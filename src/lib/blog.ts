import { decemberGuides } from "./blog-guides-dec-2026";
import { emailGuides } from "./blog-guides-emails";

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  readTime: string;
  content: string;
  // Optional SEO extras: a shorter <title> than the on-page heading, search keywords, the date the post
  // was last changed, and questions shown at the end of the post and sent as FAQPage structured data.
  seoTitle?: string;
  keywords?: string[];
  updated?: string;
  faqs?: { q: string; a: string }[];
}

export const posts: BlogPost[] = [
  ...emailGuides,
  ...decemberGuides,
  {
    slug: "how-to-ask-for-a-referral-linkedin-email-templates",
    title: "How to Ask for a Referral (LinkedIn and Email Templates That Actually Get Replies)",
    seoTitle: "How to Ask for a Referral: 7 LinkedIn and Email Templates",
    description:
      "Copy-ready referral request templates for LinkedIn and email, who to ask, when to follow up, and the mistakes that get students ignored.",
    date: "2026-12-09",
    readTime: "11 min read",
    keywords: [
      "how to ask for a referral",
      "referral message template",
      "how to ask for a referral on LinkedIn",
      "referral request email",
      "job referral message for freshers",
      "internship referral message",
      "cold message to recruiter",
    ],
    faqs: [
      {
        q: "Is it okay to ask a stranger for a referral?",
        a: "Yes, as long as you make it easy for them. Many companies pay employees a bonus for referrals that get hired, and most people remember needing help when they started. Keep the message short, mention the exact role and job link, and attach or link your resume so they can decide in a minute.",
      },
      {
        q: "How do I ask for a referral on LinkedIn without sounding desperate?",
        a: "Be specific and brief. Say who you are in one line, name the role with its job ID or link, give one reason you're a good fit, and ask a yes-or-no question like 'Would you be comfortable referring me?'. Specific requests read as confident; vague ones ('any opportunities?') read as desperate.",
      },
      {
        q: "How many people should I ask for a referral at one company?",
        a: "Start with one or two people, ideally on the same team or in the same function as the role. If nobody replies within five to seven working days, follow up once, then try one or two others. Don't message ten people at the same company on the same day.",
      },
      {
        q: "Should I ask for a referral before or after applying?",
        a: "Before, when possible. At many companies a referral creates or links your application in their system, and applying first can sometimes mean the referral isn't counted. If you've already applied, say so and include your application or candidate ID.",
      },
      {
        q: "What should I send along with a referral request?",
        a: "The job link or job ID, your resume as a PDF or link, and a two-line summary of why you fit. Some referrers also need your email address and phone number for the referral form, so include them to save a round trip.",
      },
    ],
    content: `A referral is the single biggest shortcut in tech hiring. A referred application usually gets looked at by a human, often within days, while a cold application can sit unread behind thousands of others.

The good news: most engineers are happy to refer someone, as long as the request is easy to say yes to. The bad news: most referral requests aren't. "Hi sir, please refer me for any opening" gets ignored, not because people are rude, but because there's nothing they can act on.

This guide covers who to ask, when to ask, seven templates you can copy and adapt, how to follow up, and how to keep track of everything so you don't lose the thread.

## Why referrals work so well

Recruiters are measured on hiring good people quickly. A referral is a signal that someone inside the company thinks you're worth a look, and it moves your resume from a pile of thousands into a much smaller one.

Referrals don't guarantee an interview. You still need a resume that matches the role. But they change the odds a lot, especially for students and freshers who don't have big company names on their resume yet.

## Who to ask (in order of how well it works)

1. **Alumni from your college** working at the company. A shared college is the easiest connection to make and the most likely to get a reply.
2. **Seniors you know personally,** from clubs, hackathons, internships or your hometown.
3. **People on the team that's hiring,** especially engineers one or two years into the job. They remember job hunting and are often the ones asked to give feedback on candidates.
4. **People who post about hiring.** If someone writes "my team is hiring" on LinkedIn or the [Reblet feed](/feed), they're asking to be contacted.
5. **Recruiters.** They don't refer, but they can move your application along if it fits a role they're filling.

Avoid asking very senior people (directors, VPs) for a first referral. They get far more messages and are less likely to know the specific role.

## Before you send anything: the 10-minute prep

- **Pick the exact role.** Copy the job link and the job ID. A referral for "any SDE role" is hard to submit.
- **Check that you fit.** If the role says three years of experience and you're a student, find a better match.
- **Tidy your profile.** The person will click your LinkedIn and GitHub before replying. [Rate your profile](/rank) to see what they'll notice first.
- **Have your resume ready as a link or PDF.** One page, tailored to the role.
- **Write one line about why you fit.** A project, internship or skill that matches the job description.

## Template 1: LinkedIn connection note (300 characters)

LinkedIn connection requests allow a short note. Use it to get accepted, not to ask for the referral yet.

"Hi Priya, I'm a final-year CSE student at [College] and saw you're on the payments team at [Company]. I'm applying for the SDE 1 role there and would love to ask you two quick questions about the team. Thanks!"

## Template 2: The referral request (LinkedIn message after connecting)

"Hi Priya, thanks for connecting! I'm applying for the SDE 1 role on your team (job ID 12345, link below). I've built [one relevant project, with a number, e.g. a URL shortener handling 1,000 requests a second] and interned at [Company] working on [relevant thing].

Would you be comfortable referring me? I've attached my resume, and I'm happy to send anything else you need for the form.

Job link: [link]
Resume: [link]"

Why it works: it names the role, gives proof in one sentence, asks a clear yes-or-no question, and includes everything the referrer needs.

## Template 3: Alumni from your college

"Hi Arjun, I'm a 2027 batch student from [College], [branch]. I noticed you've been at [Company] since graduating, which is exactly the path I'm hoping to follow.

I'm applying for the [Role] position (job ID [ID]). I've solved 300+ DSA problems and built [project], and my resume is linked below. If you think I'm a fit, would you be open to referring me? Either way, any tip about the interview process would mean a lot."

Shared college is your strongest hook, so lead with it.

## Template 4: Referral request by email

Subject: Referral request: [Role] ([Job ID]), [Your name], [College]

"Hi Neha,

I'm [Name], a final-year [branch] student at [College]. I found your email through [where] and saw you work on [team] at [Company].

I'm applying for the [Role] role ([link]). Two things that make me a fit:

- [Project or internship with a measurable result]
- [Skill from the job description, with proof]

Would you be comfortable referring me? My resume is attached. If it helps, my email is [email] and phone is [phone] for the referral form.

Thank you for reading,
[Name]
[LinkedIn] · [GitHub]"

Put the role and job ID in the subject line so the email is searchable later.

## Template 5: When someone posted that their team is hiring

"Hi Rahul, I saw your post about openings on the [team] team. I'm interested in the [Role] position ([link]). I've worked with [their stack] on [project], which [result]. Resume attached. Would you be open to referring me, or pointing me to the right person?"

Respond within a day or two of the post. These go fast.

## Template 6: Asking a recruiter instead

"Hi Sana, I applied for the [Role] role at [Company] ([application ID]). I'm a [graduation year] [degree] graduate with [one relevant strength]. I'd love to be considered for this or similar roles on your team. Happy to share anything else that's useful. Thank you!"

Recruiters care about fit and speed. Keep it shorter than a message to an engineer.

## Template 7: The follow-up (after 5 to 7 working days)

"Hi Priya, just bumping this in case it got buried. Totally understand if you're busy or not comfortable referring. Thanks either way!"

One follow-up is polite. Two is the limit. After that, move on to someone else at the company.

## After they refer you

- **Say thank you,** right away, even before you hear back from the company.
- **Tell them how it went.** "Got the OA, thanks again!" People like knowing their referral mattered.
- **Don't ask for status updates.** Referrers usually can't see where your application is, and asking puts them in an awkward spot.
- **Pay it forward.** Once you're in, refer the next person. Post about openings on the [Reblet feed](/feed) so juniors can find them.

## Mistakes that get referral requests ignored

- **"Please refer me for any opening."** Nobody can submit that. Always name the role.
- **No resume attached.** The referrer has to ask for it, and most won't.
- **A wall of text.** If it doesn't fit on one phone screen, cut it.
- **Copy-paste with the wrong name or company.** It happens more than you'd think, and it's instantly fatal.
- **Messaging on weekends at midnight, five times.** Send once, at a normal hour, and follow up once.
- **Applying for roles you don't fit.** A referrer's reputation is on the line too. Pick roles where your resume clearly matches.

## Keep track of who you asked

When you're messaging a dozen people across ten companies, it's easy to forget who you followed up with. Add a "Contact" and "Referral" column to your application tracker, or use the free Job applications template in [Reblet Notes](/notes):

| Company | Role | Contact | Asked on | Status | Next step |
| --- | --- | --- | --- | --- | --- |
| Example Labs | SDE 1 | Alumni, payments team | 2 Dec | Referred | Watch for OA |
| Example Corp | Backend Intern | Recruiter | 4 Dec | No reply | Follow up 11 Dec |

Write your message drafts in a notes page too. Select one and use Make it professional or Make shorter to tighten it before you send.

For a complete system for tracking applications, interviews and offers, read [how to organise placement prep with notes templates](/blog/placement-preparation-plan-notes-templates).

## Where to find roles worth a referral

Referrals are only as good as the roles you pick. Browse [reviewed software engineering jobs on Reblet](/jobs), including [internships](/jobs/internships), [new grad roles](/jobs/new-grad) and [remote roles](/jobs/remote), and ask the [Reblet community](/feed) who's hiring. You'll also find students sharing which referral messages worked for them.

## The bottom line

A good referral request is short, specific and easy to act on: the exact role, one line of proof, your resume, and a clear question. Send it to the right person, follow up once, and say thank you. Do that ten times and you'll have more interviews than a hundred cold applications would get you.`,
  },
  {
    slug: "tell-me-about-yourself-answer-for-freshers-software-engineer",
    title: "Tell Me About Yourself: The Best Answer for Freshers and Software Engineers (With Examples)",
    seoTitle: "Tell Me About Yourself: Best Answer for Freshers + Examples",
    description:
      "A simple 4-part formula for 'Tell me about yourself' in software engineering interviews, with sample answers for freshers, interns and career switchers.",
    date: "2026-12-09",
    readTime: "10 min read",
    keywords: [
      "tell me about yourself",
      "tell me about yourself for freshers",
      "tell me about yourself software engineer",
      "self introduction in interview for freshers",
      "HR interview questions for freshers",
      "introduce yourself in interview",
    ],
    faqs: [
      {
        q: "How long should my 'Tell me about yourself' answer be?",
        a: "Aim for 60 to 90 seconds when spoken, which is roughly 150 to 220 words. Long enough to cover who you are, what you've built and why you're there, short enough that the interviewer can ask follow-up questions.",
      },
      {
        q: "Should freshers talk about their family or hobbies?",
        a: "Usually not in a technical interview. Family background, hometown and hobbies use up time without showing why you fit the role. A hobby is fine as a closing line only if it says something useful about you, like competitive programming or building side projects.",
      },
      {
        q: "Is 'Tell me about yourself' the same in HR and technical rounds?",
        a: "The structure is the same, but the emphasis changes. In technical rounds, spend more time on projects and skills. In HR rounds, add a little more about why this company and how you work with people.",
      },
      {
        q: "Should I memorise my answer?",
        a: "Memorise the structure and the key points, not the exact words. A word-for-word script sounds robotic and falls apart if you're interrupted. Practise it out loud five to ten times until the order feels natural.",
      },
      {
        q: "What if I have no internship experience?",
        a: "Lead with projects, hackathons, open-source contributions, competitive programming or teaching assistant work. What matters is evidence that you can build things and learn quickly, not a company name.",
      },
    ],
    content: `"Tell me about yourself" is the first question in almost every interview, from campus placement HR rounds to final rounds at product companies. It sounds easy, which is exactly why so many candidates wing it and lose the interviewer in the first two minutes.

A good answer does one job: it gives the interviewer a clear picture of who you are and a reason to want to hear more. This guide gives you a simple formula, three full sample answers for software engineering roles, and the mistakes to avoid.

## What the interviewer actually wants

They're not asking for your life story. In the first minute they're trying to answer three questions:

- **Can this person communicate clearly?** A structured answer shows you can explain things, which engineers do every day.
- **What have they actually done?** Projects, internships and results, not adjectives like "hardworking" and "passionate".
- **Why are they here?** Whether your interest in the role and company makes sense.

Your answer also sets the agenda. Whatever you mention, especially projects, is what they'll ask about next. So mention the things you want to talk about.

## The 4-part formula

Use this order. It works for freshers, interns and experienced engineers.

1. **Present:** who you are right now, in one sentence. "I'm a final-year computer science student at [College]."
2. **Proof:** two or three things you've built or achieved, with specifics. This is the longest part.
3. **Skills:** the tools and areas you're strongest in, tied to the role.
4. **Why here:** why this role and company, in one or two sentences.

Total time: 60 to 90 seconds. Roughly 150 to 220 words.

## Sample answer 1: Fresher with projects, no internship

"I'm Ananya, a final-year computer science student at [College], graduating in 2027.

Over the last two years I've focused on backend development. My main project is a campus event booking system that about 2,000 students used during our college fest. I built the API in Node.js with PostgreSQL, and the interesting part was handling a rush of bookings in the first minute without double-booking seats, which I solved with database transactions and row-level locking.

I've also solved around 400 problems on LeetCode and Codeforces, and I enjoy graph and dynamic programming problems the most.

I'm strongest in JavaScript, SQL and Python, and I'm comfortable with Git and deploying on cloud platforms.

I applied to this role because your team builds high-traffic backend systems, which is exactly the kind of problem I enjoyed most in my project, and I'd like to learn how it's done at scale."

Why it works: one clear project with a real technical challenge, a number for scale, a clear interest, and a natural opening for the interviewer to ask about locking and transactions.

## Sample answer 2: Fresher with an internship

"I'm Rohan, a 2026 graduate in electronics and computer engineering from [College].

Last summer I interned at [Company] on their internal tools team. I built a dashboard in React that replaced a manual spreadsheet process for tracking deployments, and it cut the time the team spent on release reports from about two hours a week to fifteen minutes.

Outside the internship, I built a Chrome extension for summarising long articles that has around 500 users, and I contribute small fixes to an open-source UI library.

My strongest skills are React, TypeScript and Python, and I'm comfortable working with REST APIs and writing tests.

I'm excited about this frontend role because your product is used by a lot of people every day, and I'd like to work where UI performance and accessibility really matter."

## Sample answer 3: Switching from a service company or non-CS branch

"I'm Karthik, a software engineer with one year of experience at [Service Company], where I work on a Java backend for a banking client. I graduated in mechanical engineering, taught myself programming in college, and moved into software through campus placement.

At work, I own two microservices and recently reduced a slow report query from 40 seconds to under 2 seconds by adding indexes and rewriting the query, which the client now uses daily.

In parallel, I've been preparing for product company roles: I've solved 350 DSA problems and built a URL shortener with caching and rate limiting to learn system design basics.

My strongest skills are Java, Spring Boot and SQL.

I'm applying here because I want to work on a product end to end rather than on a client's requirements, and your team's work on [area] lines up with what I've been learning."

## How to adapt it for HR rounds

HR rounds use the same structure with slightly different weights:

- Keep the proof shorter and less technical. "I built an event booking app used by 2,000 students" is enough.
- Add one line about how you work with people: leading a club, mentoring juniors, working in a team on a hackathon.
- Make the "why here" part more specific: the company's product, values, or training programme.

## Mistakes that weaken your answer

- **Reading out your resume.** They have it. Pick the two or three most relevant things and tell them as short stories.
- **Starting with your school marks and family.** Lead with the present, not with 10th standard percentages.
- **Adjectives without proof.** "I'm a quick learner" means nothing. "I learnt React in two weeks to ship my internship project" means a lot.
- **Going over two minutes.** If the interviewer has to interrupt you, it's too long.
- **Ending weakly.** Don't trail off with "...so yeah, that's it." End on why you want this role.
- **Mentioning things you can't discuss.** If you name a technology, expect a question about it.

## Practise it the right way

1. Write your answer using the 4-part formula.
2. Read it out loud and time it. Cut anything over 90 seconds.
3. Record yourself once on your phone. You'll hear filler words you didn't notice.
4. Write three versions: one for backend roles, one for frontend, and one for HR rounds.
5. Practise with a friend and ask them what they remember. Whatever they remember is your strongest point.

Keep all three versions in one page in [Reblet Notes](/notes). Select your draft and use Make shorter or Fix spelling and grammar to tighten it, and put your project stories in toggles so you can test yourself on them. The free Interview prep template already has sections for your stories and questions to ask.

## Questions that usually come next

Your introduction shapes the rest of the interview. Be ready for:

- "Tell me more about [the project you mentioned]."
- "What was the hardest part, and how did you solve it?"
- "What would you do differently now?"
- "Why do you want to leave your current job?" (if you're working)
- "Where do you see yourself in a few years?"

For each project you mention, prepare a short story using situation, task, action and result. Our guide to [technical interview mistakes to avoid](/blog/technical-interview-mistakes-to-avoid) covers what to do once the coding part starts.

## The bottom line

A great "Tell me about yourself" answer is short, specific and points the interviewer toward your strongest work. Present, proof, skills, why here. Practise it until it sounds natural, and it will set the tone for everything after it.

Want feedback before the real thing? Post your answer on the [Reblet feed](/feed) and ask other students and engineers what they'd change, and [rate your profile](/rank) so your LinkedIn and GitHub back up what you say.`,
  },
  {
    slug: "software-engineer-resume-for-freshers-format-examples",
    title: "Software Engineer Resume for Freshers: Format, Sections and Examples That Pass ATS",
    seoTitle: "Software Engineer Resume for Freshers: Format + Examples",
    description:
      "How to write a one-page fresher software engineer resume: the right format, what to put in each section, bullet point examples and an ATS checklist.",
    date: "2026-12-09",
    readTime: "13 min read",
    keywords: [
      "software engineer resume for freshers",
      "fresher resume format",
      "resume for software engineer fresher",
      "ATS friendly resume",
      "resume for campus placement",
      "SDE resume",
      "resume projects section",
    ],
    faqs: [
      {
        q: "Should a fresher resume be one page?",
        a: "Yes. Recruiters spend well under a minute on a first pass, and a fresher rarely has two pages of relevant material. One tight page with your best projects is stronger than two pages padded with coursework and hobbies.",
      },
      {
        q: "Should I include my CGPA and 10th and 12th marks?",
        a: "Include your CGPA if it's above most companies' cutoffs (often 7 or 7.5 out of 10) or if the company asks for it. Many campus drives in India require 10th and 12th percentages, so keep them on your campus version. For off-campus and international applications, CGPA alone is usually enough.",
      },
      {
        q: "What is an ATS-friendly resume?",
        a: "One that applicant tracking systems can read correctly: a single-column layout, standard section headings like Education, Experience, Projects and Skills, real text rather than images, and no tables or text boxes for key information. Save it as a PDF unless the company asks for Word.",
      },
      {
        q: "How many projects should I put on my resume?",
        a: "Two to four. Pick the ones that are most relevant to the role and that you can talk about in depth. One substantial project with real users or a hard technical problem beats five tutorial clones.",
      },
      {
        q: "Should I add a photo or an objective to my resume?",
        a: "No photo for software roles, especially outside India. Skip the generic objective too. If you want a summary, write one or two specific lines about what you build and what role you're targeting.",
      },
    ],
    content: `Your resume has one job: get you to the interview. For a fresher, that means convincing a recruiter in about 30 seconds that you can build things, and getting past the software that filters resumes before a human sees them.

Most fresher resumes fail for the same few reasons: they're two pages long, they list skills without proof, and every project bullet says "developed a web application using React". This guide shows you how to fix all of that, section by section, with examples.

## The format that works

- **One page.** No exceptions for freshers.
- **Single column.** Two-column designs look nice but often confuse resume-parsing software.
- **Standard fonts, 10 to 11 point size,** with consistent spacing.
- **Reverse chronological order** within each section: most recent first.
- **PDF file,** named sensibly: "Firstname-Lastname-Resume.pdf", not "resume_final_v3.pdf".
- **Plain text, not images.** If you can't select the text with your mouse, neither can the software.

## The sections, in order

For most freshers, this order works:

1. Header (name and contact)
2. Education
3. Experience (internships, if any)
4. Projects
5. Skills
6. Achievements (optional)

If you have a strong internship, keep Experience above Projects. If your projects are much stronger than your internship, it's fine to put Projects first.

## Header

Name in a larger font, then one line with: phone, email, LinkedIn, GitHub, and portfolio if you have one. Use a professional email address. Make the links clickable.

Before you send any resume, check what recruiters will see when they click those links. [Rate your profile](/rank) to get an AI score and specific fixes for your GitHub, LinkedIn and portfolio.

## Education

One or two lines per entry:

"B.Tech in Computer Science, [College], 2023 to 2027. CGPA: 8.4/10"

For campus placements in India, add your 12th and 10th percentages if they're required. Add relevant coursework only if you're short on content, and keep it to one line (Data Structures, Operating Systems, DBMS, Computer Networks).

## Experience

Internships, part-time development work, freelance projects for real clients, and teaching assistant roles all count. For each:

"Software Engineering Intern, [Company], May to July 2026"

Then two to four bullets. Every bullet should follow this pattern: **action verb + what you built + how + result (with a number if possible).**

Weak bullet:
"Worked on the backend of the company website."

Strong bullet:
"Built a REST API in Node.js and PostgreSQL for the order history page, reducing page load time from 3.2 to 0.9 seconds for about 20,000 daily users."

More strong examples:

- "Automated weekly deployment reports with a Python script and Slack integration, saving the team about 2 hours a week."
- "Added unit tests for the payments module in Jest, raising coverage from 40% to 78% and catching 3 production bugs before release."
- "Migrated 12 legacy forms to React with TypeScript, cutting form-related support tickets by about a third."

If you don't know the exact number, estimate honestly and be ready to explain how you estimated.

## Projects: the most important section for freshers

Recruiters know freshers don't have much work experience. Projects are where you prove you can build things. For each project:

"[Project name] | [Tech stack] | [GitHub link] [Live link]"

Then two or three bullets covering what it does, the hardest technical part, and any usage or results.

Example:

"Campus Events | Next.js, Node.js, PostgreSQL, Redis | GitHub · Live"

- "Built an event booking platform used by about 2,000 students during the college fest, with QR-code tickets and an admin dashboard."
- "Prevented double-booking under a burst of 300 requests a second using database transactions and a Redis-based queue."
- "Deployed with Docker and set up CI with GitHub Actions, running tests on every pull request."

### What makes a project stand out

- **Real users,** even 50 classmates.
- **A hard problem you solved:** concurrency, performance, scaling, an unusual algorithm.
- **Deployed and working.** A live link that loads beats a perfect README.
- **Clean code on GitHub** with a clear README and screenshots.

### Projects to avoid leading with

To-do apps, weather apps, calculator clones and straight-from-YouTube tutorials. They're fine for learning, but everyone has them. If one is all you have, extend it with something unusual and write about that part. For more ideas, see [side projects that actually get you hired](/blog/side-projects-that-actually-get-you-hired).

## Skills

Group them so they're easy to scan:

- **Languages:** Java, Python, JavaScript, SQL
- **Frameworks:** React, Node.js, Spring Boot
- **Tools:** Git, Docker, Linux, AWS (basic)
- **Core:** Data Structures and Algorithms, OOP, DBMS, Operating Systems

Only list what you can answer questions about. If you used something once in a tutorial, leave it off. Avoid skill bars and ratings like "Python: 4 out of 5 stars"; they mean nothing to a recruiter.

## Achievements

Short, specific and relevant:

- "Codeforces rating 1650 (Expert), LeetCode 500+ problems"
- "Finalist, Smart India Hackathon 2026 (top 5 of 120 teams)"
- "Teaching assistant for Data Structures, 2 semesters, 60 students"

Skip participation certificates and online course completions unless they're well-known and relevant.

## The ATS checklist

Many companies use an applicant tracking system (ATS) to store and search resumes. To make sure yours is read correctly:

- Use standard section headings: Education, Experience, Projects, Skills.
- Keep everything in one column with no text boxes or tables for key details.
- Mirror important keywords from the job description, honestly. If the job says "REST APIs" and you've built them, use that phrase.
- Don't put important information in headers, footers or images.
- Spell out abbreviations once where it helps: "Amazon Web Services (AWS)".

## Tailor it for each type of role

Keep a master resume with everything, then make short versions:

- **Backend:** lead with API, database and system projects.
- **Frontend:** lead with UI projects, performance and accessibility work, plus a live portfolio.
- **Campus mass recruiters:** make sure required academic details are present and the format is clean and conservative.
- **Product companies:** emphasise DSA achievements and your hardest technical project.

You can keep all the versions, and notes about what each company asked for, in one page in [Reblet Notes](/notes). Use a toggle per version so the page stays tidy.

## Common fresher resume mistakes

- **Two or three pages.**
- **An objective like "Seeking a challenging position in a reputed organisation".** Delete it.
- **Every bullet starts with "Worked on" or "Responsible for".** Use strong verbs: built, designed, reduced, automated, shipped.
- **No links.** GitHub and a live demo are your best evidence.
- **Typos.** Read it out loud, then run it through a grammar checker.
- **Listing every technology you've ever touched.** It invites questions you can't answer.
- **Photos, date of birth, marital status and full address.** Not needed for software roles.

## Get feedback before you apply

Your friends see your resume differently than recruiters do. Before a big application round:

1. Ask a senior working in the industry to review it.
2. Post it (with personal details removed) on the [Reblet feed](/feed) under the Resume topic and ask for honest feedback.
3. Check your online profiles with [Rate My Profile](/rank).
4. Read [how to stand out to recruiters with achievements, not skills](/blog/stand-out-to-recruiters-achievements-not-skills).

Then start applying. Browse [internships](/jobs/internships) and [new grad roles](/jobs/new-grad) on Reblet, and track every application with the [placement prep templates](/blog/placement-preparation-plan-notes-templates).

## The bottom line

A strong fresher resume is one page, easy to scan, and full of proof: projects with real problems solved, bullets with numbers, and links that work. Spend an afternoon getting it right, and every application after that gets easier.`,
  },
  {
    slug: "off-campus-placement-guide-freshers-india",
    title: "Off-Campus Placement Guide for Freshers in India: How to Get a Software Job Without Campus Drives",
    seoTitle: "Off-Campus Placement Guide for Freshers (Software Jobs)",
    description:
      "How freshers in India land software jobs off campus: where to find openings, how to apply, referrals, online assessments, a weekly routine and a tracker.",
    date: "2026-12-09",
    readTime: "14 min read",
    keywords: [
      "off campus placement",
      "off campus jobs for freshers",
      "off campus drive for 2026 batch",
      "off campus drive for 2027 batch",
      "how to get a job without campus placement",
      "software jobs for freshers in India",
      "fresher jobs IT",
    ],
    faqs: [
      {
        q: "Is it possible to get a good software job off campus?",
        a: "Yes. Many freshers at product companies and startups were hired off campus, especially those from colleges with few product company visits. It takes more organisation than campus placement: you have to find openings, get referrals and track applications yourself.",
      },
      {
        q: "Where can freshers find off-campus openings?",
        a: "Company careers pages, LinkedIn job posts and hiring posts, referrals from alumni, hiring challenges and coding contests run by companies, job boards, and student communities where people share openings. Checking careers pages of your target companies every week is the most reliable source.",
      },
      {
        q: "How many off-campus applications should I send?",
        a: "Quality beats volume. Ten to twenty well-matched applications a week, with referrals for the best ones, usually works better than a hundred untargeted ones. Track all of them so you can follow up and avoid duplicates.",
      },
      {
        q: "Can I apply off campus if I already have a campus offer?",
        a: "Usually yes, but check your college's placement policy first. Some colleges restrict students who have accepted a campus offer from sitting for more drives, and some offers have conditions. Off-campus applications are generally your own decision, but be honest and professional if you later decline an offer.",
      },
      {
        q: "Do off-campus drives have CGPA cutoffs?",
        a: "Some do, often around 6 to 7.5 out of 10, and some mass hiring drives also have backlog rules and batch year limits. Many startups and product companies care much more about your skills and projects. Always read the eligibility section before applying.",
      },
    ],
    content: `If your college doesn't get many product company visits, or you missed out during campus season, off-campus hiring is your way in. A huge number of software engineers in India got their first job this way.

Off-campus isn't harder than campus placement, but it's less organised. Nobody sends you a notice with the date of the drive. You have to find the openings, make your application stand out, get referrals, and keep track of dozens of applications at once. This guide shows you how.

## Campus vs off-campus: what's different

| | Campus placement | Off-campus |
| --- | --- | --- |
| Who finds the opening | Your placement cell | You |
| Competition | Students from your college | Applicants from everywhere |
| Timeline | Fixed drive dates | All year round |
| Eligibility | College rules plus company cutoffs | Company rules only |
| Biggest advantage | Structured and predictable | Far more companies and roles |
| Biggest challenge | Limited companies | Getting noticed among many applicants |

The good news: off-campus gives you access to many more companies than visit any single college. The challenge is standing out, which is what referrals, a strong resume and a fast response to openings solve.

## Step 1: Get your basics ready (week 1)

Before applying anywhere, get these in place. They'll be used in every application.

- **A one-page resume** tailored to software roles. Follow our [fresher resume guide](/blog/software-engineer-resume-for-freshers-format-examples).
- **A LinkedIn profile** with a clear headline ("Final-year CSE student | Backend | Java, Spring Boot"), a photo, and your projects in the Featured section.
- **A GitHub profile** with two or three pinned projects and proper READMEs.
- **A short introduction** you can paste into messages. See our guide to [answering "Tell me about yourself"](/blog/tell-me-about-yourself-answer-for-freshers-software-engineer).

Then [rate your profile](/rank) to get an AI score and specific suggestions for your GitHub, LinkedIn and portfolio before recruiters see them.

## Step 2: Make a target list

Split companies into three groups:

- **Dream companies (10 to 15):** the product companies you'd most like to join. Apply with referrals only.
- **Good fits (20 to 30):** mid-size product companies and funded startups. Apply directly plus referrals where you can.
- **Safety options (10+):** large service companies and their national hiring programmes, which often run off-campus drives for each graduating batch.

Write the list into your tracker now. Having names in front of you makes the weekly routine much faster.

## Step 3: Know where openings appear

- **Company careers pages.** Check your target list once a week. Bookmark the filtered search for "graduate", "fresher", "new grad", "SDE 1" or "entry level".
- **LinkedIn.** Use job alerts for "software engineer fresher", "SDE 1" and "graduate engineer trainee", and follow your target companies. Read [how to use LinkedIn for software jobs](/blog/how-to-use-linkedin-for-swe-jobs).
- **Hiring posts.** Engineers and recruiters often post "we're hiring freshers" with a form or email. These posts fill quickly, so act within a day.
- **Hiring challenges and coding contests.** Some companies hire through contests on coding platforms. A good rank can lead straight to an interview.
- **Job boards.** [Reblet's job board](/jobs) lists jobs from company career pages in every country plus [remote roles](/jobs/remote); some remote roles accept candidates in India, so check the location rules on each.
- **Student communities.** People share openings, referral offers and recent interview experiences on the [Reblet feed](/feed). Follow the Interview and OA topics.

## Step 4: Apply the right way

1. **Read the eligibility section first:** batch year, degree, CGPA cutoff, backlog rules and location.
2. **Tailor your resume** in five minutes: reorder projects and mirror key words from the job description, honestly.
3. **Find a referral** for good-fit and dream companies. Use the templates in our guide to [asking for a referral](/blog/how-to-ask-for-a-referral-linkedin-email-templates).
4. **Apply early.** Many roles are reviewed on a rolling basis. A posting that's two weeks old may already have most of its interview slots filled.
5. **Log it in your tracker** the moment you apply.

## Step 5: Prepare for online assessments

Most off-campus processes start with an online assessment (OA): two to four coding problems in 60 to 120 minutes, sometimes with aptitude or multiple-choice sections on core subjects.

- Practise timed sets of two or three problems, not single problems with no clock.
- Learn the common patterns: arrays and hashing, two pointers, sliding window, binary search, BFS and DFS, and basic dynamic programming.
- Read the platform's rules before starting, and test your camera and internet if it's proctored.

Our full guide on [how to prepare for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests) covers the patterns and strategy in detail.

## Step 6: Clear the interviews

Off-campus interviews for freshers usually include:

- **One or two technical rounds:** DSA problems, a discussion of your projects, and core subjects (OOP, DBMS, OS, networks).
- **Sometimes a low-level design or system design round** at product companies.
- **A managerial or HR round:** your motivation, teamwork stories, and logistics like location and joining date.

After every round, write down what you were asked. The same questions come up again and again. For behavioural questions, see our guide to [behavioral interview questions for software engineers](/blog/behavioral-interview-questions-software-engineers-star-answers).

## A weekly routine that works

| Day | Focus |
| --- | --- |
| Monday | Check careers pages for your target list, add new openings to the tracker |
| Tuesday | Send 3 to 5 referral requests, apply to good-fit roles |
| Wednesday | Timed OA practice (2 to 3 problems) |
| Thursday | Core subjects revision, apply to new roles |
| Friday | Project polishing or a mock interview with a friend |
| Saturday | Contest or longer practice set |
| Sunday | Update the tracker, follow up on old applications, plan next week |

Two to three focused hours a day, every day, beats an occasional twelve-hour sprint.

## Track every application

When you're applying to 50 companies, you will forget something important unless you write it down. Use a simple table:

| Company | Role | Source | Applied | Referral | Status | Next step |
| --- | --- | --- | --- | --- | --- | --- |
| Example Labs | SDE 1 | Careers page | 2 Dec | Alumni | OA received | Attempt by 6 Dec |
| Example Tech | Graduate Engineer Trainee | National drive | 25 Nov | None | Applied | Exam date TBA |
| Example Systems | Backend Engineer | LinkedIn post | 30 Nov | Recruiter | Interview | Revise DBMS |

The free Job applications template in [Reblet Notes](/notes) gives you this table plus a follow-ups checklist. For a complete setup with a DSA plan and offer comparison, see [how to organise placement prep with notes templates](/blog/placement-preparation-plan-notes-templates).

## Avoid fake jobs and scams

Off-campus job hunting attracts scammers. Red flags:

- Asking you to pay a fee for training, registration, a laptop or a "security deposit".
- An offer without any interview, or after a five-minute chat.
- Email addresses from free email providers claiming to be a big company's HR.
- Pressure to accept or pay within hours.

Real companies don't charge candidates to apply or join. When in doubt, check the opening on the company's official careers page.

## Staying motivated

Off-campus hiring has a lot of silence and rejection. That's normal. A few things help:

- **Measure inputs, not outcomes.** "10 applications and 5 referral requests this week" is something you control.
- **Celebrate small wins.** An OA cleared or a referral given is progress.
- **Talk to people going through the same thing.** Share wins and rejections on the [Reblet feed](/feed). You'll find you're not alone, and people share openings there too.

## The bottom line

Off-campus placement rewards organisation and consistency. Get your resume and profiles ready, build a target list, check openings every week, ask for referrals, practise timed assessments, and track everything. Most people who do this for two or three months land interviews, and most people who land enough interviews land an offer.`,
  },
  {
    slug: "how-to-prepare-for-online-assessments-coding-tests",
    title: "How to Prepare for Online Assessments (OA): Coding Tests for Internships and New Grad Jobs",
    seoTitle: "How to Pass Online Assessments (OA): Coding Test Guide",
    description:
      "What online assessments look like, the patterns that come up most, a 4-week prep plan, test-day strategy and what to do when you get stuck.",
    date: "2026-12-09",
    readTime: "13 min read",
    keywords: [
      "online assessment",
      "how to prepare for online assessment",
      "OA coding test",
      "coding assessment for internship",
      "HackerRank test preparation",
      "CodeSignal assessment",
      "new grad online assessment",
    ],
    faqs: [
      {
        q: "What is an online assessment (OA)?",
        a: "An online assessment is a timed coding test that many companies send after you apply, before any interview. It usually has two to four programming problems to solve in 60 to 120 minutes on a platform like HackerRank, CodeSignal or a company's own tool, and sometimes includes multiple-choice, debugging or work-style questions.",
      },
      {
        q: "How long do I have to complete an OA?",
        a: "Most companies give you a window of a few days to a week to start the test, and once you start, the timer usually runs for 60 to 120 minutes. Check the email carefully for both the deadline and the duration.",
      },
      {
        q: "Do I need to solve every problem to pass an OA?",
        a: "Not always. Many candidates move forward after fully solving most problems and partly solving the hardest one. Passing all test cases on the easier problems usually matters more than a half-working attempt at every problem.",
      },
      {
        q: "Which programming language is best for online assessments?",
        a: "The one you're fastest and most accurate in. Python is popular because it's concise, while C++ and Java are common for performance-sensitive problems. Switching languages right before an OA usually costs more time than it saves.",
      },
      {
        q: "Can companies tell if I cheat on an OA?",
        a: "Often, yes. Platforms can record your screen, webcam and keystrokes, detect copy-paste and flag similar code across candidates, and companies follow up with live interviews on the same skills. Cheating risks a ban from the company and doesn't prepare you for the next rounds.",
      },
    ],
    content: `For most internships and new grad roles, the first real hurdle isn't an interview. It's an online assessment: a timed coding test you take alone, at home, often within days of applying. Thousands of applicants take the same test, and only a fraction move on.

The good news is that OAs are very predictable. The same patterns come up again and again, the format barely changes between companies, and a few weeks of focused practice make a big difference. This guide covers what to expect, what to study, a four-week plan and how to handle test day.

## What an online assessment looks like

- **Two to four coding problems,** usually one or two easier ones and one harder one.
- **60 to 120 minutes** in total, with the timer starting when you open the test.
- **Hidden test cases.** You see a few examples; your score depends on many more you can't see, including edge cases and large inputs.
- **Sometimes extra sections:** multiple-choice questions on data structures or core subjects, a debugging task, a SQL query, or a work-style questionnaire.
- **Sometimes proctoring:** webcam, screen recording or a browser lockdown.

Popular platforms include HackerRank, CodeSignal, HackerEarth and companies' own tools. The interface differs slightly, but the skills are the same.

## The patterns that come up most

You don't need to know everything. These patterns cover the majority of OA problems for interns and new grads:

| Pattern | Typical problem | Key idea |
| --- | --- | --- |
| Hashing | Count pairs, find duplicates, group anagrams | Use a hash map to remember what you've seen |
| Two pointers | Pair with a target sum in a sorted array | Move pointers inward based on a comparison |
| Sliding window | Longest substring with a condition | Grow the window, shrink when it breaks the rule |
| Prefix sums | Sum or count over many subarrays | Precompute running totals |
| Sorting and greedy | Scheduling, intervals, minimum cost | Sort first, then make the locally best choice |
| Binary search | Minimum capacity or time that works | Binary search on the answer, check if it's feasible |
| BFS and DFS | Islands, shortest path in a grid | Explore neighbours, mark visited |
| Heaps | K largest, merging sorted lists, scheduling | Keep the best candidates in a priority queue |
| Dynamic programming | Ways to climb, min cost path, knapsack | Define a state, write the transition |
| Simulation and strings | Parse input, follow rules exactly | Careful implementation, edge cases |

Many OA problems are "easy or medium in disguise": a long story wrapped around a standard pattern. Practise spotting the pattern from the story.

## A 4-week OA prep plan

This plan assumes about two hours a day. If you have more time, add more problems; if less, stretch it out.

### Week 1: Foundations

- Arrays, strings, hashing, two pointers and prefix sums.
- 15 to 20 easy and medium problems.
- Learn your language's standard library well: sorting with custom keys, hash maps, heaps, string building.

### Week 2: Core patterns

- Sliding window, sorting with greedy, binary search on the answer, stacks.
- 15 to 20 medium problems.
- Start timing yourself: 25 minutes per medium problem.

### Week 3: Graphs and dynamic programming

- BFS, DFS, grids, topological sort, union find.
- One-dimensional and two-dimensional dynamic programming.
- 12 to 15 problems, mostly medium.

### Week 4: Full mock tests

- Three or four full timed mocks: two or three problems in 90 minutes, in one sitting, no breaks.
- Review every mistake and write down why it happened.
- Revisit problems you couldn't solve in weeks 1 to 3.

## Track what you practise

Keep a simple table of every problem you attempt:

| Problem | Pattern | Time taken | Solved alone? | Mistake to remember |
| --- | --- | --- | --- | --- |
| Longest substring without repeats | Sliding window | 18 min | Yes | Forgot to move left pointer past the duplicate |
| Minimum days to make bouquets | Binary search on answer | 35 min | No | Didn't see the monotonic check |

The free LeetCode tracker template in [Reblet Notes](/notes) gives you this table, a patterns checklist and code blocks with syntax highlighting. Put the key idea for each problem you missed inside a toggle, so you can test yourself before revealing it.

## Test-day strategy

### Before you start

- Read the email: deadline, duration, allowed languages, whether you can use your own IDE, and proctoring rules.
- Use a reliable laptop, charger plugged in, stable internet, quiet room.
- Do one warm-up easy problem 20 minutes before.

### In the first five minutes

- **Read every problem before coding.** Then start with the one you're most confident about, not necessarily the first.
- **Check the constraints.** Input size tells you which complexity you need. Up to about 100,000 elements usually means O(n log n) or better.

### While coding

- **Get a correct solution first,** even if it's not the fastest. Partial credit often comes from passing some test cases.
- **Test with your own edge cases:** empty input, one element, all equal values, very large numbers, negative numbers.
- **Watch for integer overflow** in languages like Java and C++.
- **Don't get stuck.** If you've spent 20 minutes with no progress, move on and come back.

### In the last ten minutes

- Submit everything that passes some tests.
- For an unsolved problem, a brute-force solution that passes small cases is better than nothing.

## When you get stuck on a problem

1. Re-read the problem and restate it in one sentence.
2. Work through the examples by hand and look for a pattern.
3. Ask which pattern from the table fits the constraints.
4. Write the brute force and see which part is slow.
5. Ask whether sorting, a hash map or binary search on the answer removes that slow part.

## After the OA

- **Write down the problems** (in your own words) right after the test. Patterns repeat across companies.
- **Don't panic about silence.** Results can take anywhere from a few days to several weeks.
- **Keep applying.** One OA is one of many. The more you take, the better you get.

Students share recent OA experiences on the [Reblet feed](/feed) under the OA topic. It's one of the best ways to see what's coming up right now.

## Common OA mistakes

- **Starting to code before reading all the problems.**
- **Ignoring constraints** and writing an O(n squared) solution for 100,000 elements.
- **Not testing edge cases** and losing hidden test cases.
- **Spending the whole test on the hardest problem.**
- **Taking the OA on a phone or a bad connection.**
- **Leaving it until the last hour before the deadline.** Unexpected issues happen. Start a day early.

## What comes after a good OA

Pass the OA and you'll usually move to one or more technical interviews, then a behavioural round. Prepare for both:

- [Technical interview mistakes to avoid](/blog/technical-interview-mistakes-to-avoid)
- [Behavioral interview questions for software engineers, with STAR answers](/blog/behavioral-interview-questions-software-engineers-star-answers)
- [How to answer "Tell me about yourself"](/blog/tell-me-about-yourself-answer-for-freshers-software-engineer)

## The bottom line

Online assessments reward pattern recognition, speed and careful testing. Learn the ten patterns, practise under a timer, track your mistakes and use a clear test-day routine. Then apply widely, because every OA you take makes the next one easier. Find open roles on Reblet's [internships](/jobs/internships) and [new grad](/jobs/new-grad) pages.`,
  },
  {
    slug: "behavioral-interview-questions-software-engineers-star-answers",
    title: "Behavioral Interview Questions for Software Engineers: 15 Common Questions With STAR Answers",
    seoTitle: "Software Engineer Behavioral Interview Questions (STAR)",
    description:
      "The 15 behavioral questions software engineering interns and new grads get asked most, how to answer with the STAR method, and sample answers you can adapt.",
    date: "2026-12-09",
    readTime: "14 min read",
    keywords: [
      "behavioral interview questions for software engineers",
      "STAR method interview",
      "STAR method examples",
      "behavioral interview questions new grad",
      "tell me about a time you failed",
      "conflict with a teammate interview answer",
      "leadership principles interview",
    ],
    faqs: [
      {
        q: "What is the STAR method?",
        a: "STAR stands for Situation, Task, Action and Result. You briefly set the scene, explain what you were responsible for, describe what you specifically did, and finish with the outcome, ideally with a number and what you learned. It keeps answers focused and easy to follow.",
      },
      {
        q: "How long should a behavioral answer be?",
        a: "About two minutes. Spend roughly 15 percent on the situation and task, 60 percent on your actions, and 25 percent on the result and what you learned. If you're over three minutes, cut the background.",
      },
      {
        q: "How many stories do I need to prepare?",
        a: "Six to eight strong stories are enough for most interviews, because each story can answer several questions. Cover a technical challenge, a conflict, a failure, leadership, a tight deadline, learning something fast, and helping someone else.",
      },
      {
        q: "Can I use school or project examples as a new grad?",
        a: "Yes. Interviewers expect examples from class projects, hackathons, clubs, part-time jobs and internships. What matters is that the story shows your own actions and judgment, not where it happened.",
      },
      {
        q: "What if I don't have a story about failure?",
        a: "Everyone does. Think of a missed deadline, a bug you shipped, a project that didn't work out, or feedback that surprised you. Pick a real but recoverable failure and spend most of the answer on what you changed afterwards.",
      },
    ],
    content: `Many candidates spend months on coding practice and ten minutes on behavioural questions, then lose offers because of them. Big tech companies often weigh behavioural signals heavily, and at some companies a dedicated behavioural round can sink an otherwise strong interview.

Behavioural questions are predictable, though. This guide covers the STAR method, the 15 questions software engineering interns and new grads are asked most, sample answers, and a system for preparing a small set of stories that cover almost everything.

## What interviewers are looking for

Behavioural questions test how you work, not what you know. Interviewers usually look for:

- **Ownership:** do you take responsibility and follow through?
- **Collaboration:** can you work with people who disagree with you?
- **Learning:** do you learn from mistakes and pick up new things quickly?
- **Judgment:** do you make sensible trade-offs under time pressure?
- **Communication:** can you explain what happened clearly and briefly?

Your stories should make these qualities obvious without you having to say "I'm a team player".

## The STAR method

Structure every answer in four parts:

| Part | What to say | Share of time |
| --- | --- | --- |
| Situation | The context in one or two sentences | About 10% |
| Task | What you were responsible for | About 5% |
| Action | What you did, step by step, using "I" | About 60% |
| Result | The outcome, ideally with a number, and what you learned | About 25% |

The most common mistake is spending a minute on the situation and ten seconds on the action. Interviewers want to hear what you did.

## Build a story bank first

Instead of preparing 50 answers, prepare six to eight stories that each answer several questions:

1. **A hard technical problem** you solved.
2. **A conflict or disagreement** with a teammate.
3. **A failure or mistake** and what you changed.
4. **A time you led** something, formally or informally.
5. **A tight deadline** or competing priorities.
6. **Learning something new quickly.**
7. **Helping someone else** succeed.
8. **Going beyond what was asked.**

Write each one out in STAR form. Then, for each question below, pick the best story.

Keep your story bank in one page in [Reblet Notes](/notes): one toggle per story, with the STAR outline inside. The free Interview prep template already has toggles for "A project I'm proud of", "A time I disagreed with a teammate" and "A bug that took me a while to find".

## The 15 most common questions

### 1. Tell me about yourself

Not strictly behavioural, but it opens almost every round. Use a short present, proof, skills and why-here structure. See our full guide to [answering "Tell me about yourself"](/blog/tell-me-about-yourself-answer-for-freshers-software-engineer).

### 2. Tell me about a challenging technical problem you solved

Use your hardest technical story. Explain the problem simply, the approaches you considered, why you picked one, and the measurable result.

**Sample answer (condensed):** "During my internship, our API's p95 latency jumped from 200 ms to 2 seconds after a release (S). I was asked to find the cause (T). I added timing logs around each database call, found a new query doing a full table scan, confirmed it with the query plan, added a composite index and rewrote the query to fetch only the needed columns (A). Latency dropped back to 180 ms, and I added a check to our CI that flags queries without an index on large tables (R)."

### 3. Tell me about a time you disagreed with a teammate

Show that you disagree respectfully, use data, and commit once a decision is made.

**Sample answer (condensed):** "In a hackathon, my teammate wanted to build our own authentication, and I thought we should use a managed service (S, T). Instead of arguing, I suggested we each list the time and risk of our approach. I estimated our own auth at six hours with security risks; the service took one hour (A). We went with the service, finished on time and placed second. My teammate later used the saved time to build the feature judges liked most (R)."

### 4. Tell me about a time you failed

Pick a real failure, take responsibility, and focus on what you changed.

**Sample answer (condensed):** "In my second-year group project, I promised to finish the backend in a week but underestimated it, and we missed our demo deadline (S, T). I told the team as soon as I realised, split the remaining work into smaller tasks, and asked a teammate to pair with me on the hardest part (A). We demoed four days late and lost some marks. Since then, I break work into half-day tasks before estimating, and I flag risks on day one instead of the last day (R)."

### 5. Tell me about a time you showed leadership

Leadership doesn't need a title. Organising a study group, leading a club project or taking charge of a messy situation all count.

### 6. Tell me about a time you worked under a tight deadline

Show prioritisation: what you cut, what you kept, and how you communicated.

### 7. Tell me about a time you had to learn something quickly

Show your learning process: documentation, small experiments, asking the right people.

### 8. Tell me about a time you received critical feedback

Show that you listened, didn't get defensive, and changed something specific.

### 9. Tell me about a time you made a mistake in code that reached users

Explain how you found it, fixed it quickly, communicated it and prevented it from happening again (tests, alerts, reviews).

### 10. Tell me about a time you helped a teammate

Mentoring a junior, unblocking a classmate or improving documentation all work.

### 11. Tell me about a time you had to deal with ambiguity

Show that you asked clarifying questions, made reasonable assumptions, wrote them down and checked in early.

### 12. Tell me about a time you went above and beyond

Pick something you weren't asked to do that made a real difference, like automating a painful manual process.

### 13. Tell me about a time you had to make a trade-off

Speed vs quality, scope vs deadline, simple vs scalable. Explain how you decided and what you'd do differently.

### 14. Why do you want to work here?

Be specific: the product, the team's technical problems, the company's engineering culture. Generic praise sounds memorised.

### 15. Do you have any questions for us?

Always ask two or three. Good ones: "What does a great first 90 days look like for an intern on this team?", "How does the team review code?", "What's the hardest technical problem the team is working on?"

## Company values and leadership principles

Some companies publish values or leadership principles and build behavioural questions around them. Read them before your interview and map your story bank to them. For example, a value about customer focus fits a story where you changed a feature after talking to users; a value about bias for action fits a story where you shipped something useful quickly.

## How to practise

1. Write each story in STAR form, under 300 words.
2. Say each one out loud and time it. Aim for two minutes.
3. Record one practice answer and listen back for filler words and rambling.
4. Practise with a friend who asks follow-up questions: "What would you do differently?", "What did your teammate think?"
5. Before each interview, re-read the job description and pick which stories match the role.

Select a draft answer in [Reblet Notes](/notes) and use Make shorter or Fix spelling and grammar to tighten it before you practise.

## Mistakes to avoid

- **Saying "we" for everything.** Interviewers need to know what you did.
- **No result.** Always end with an outcome and, ideally, a number.
- **Blaming others** in conflict or failure stories.
- **Fake failures** like "I work too hard". They sound rehearsed and evasive.
- **Rambling.** If your answer has a two-minute backstory, cut it.
- **The same story for every question.** Prepare variety.

## The bottom line

Behavioural interviews reward preparation. Build six to eight STAR stories, practise them out loud, map them to the company's values, and keep the focus on what you did and what happened. Combined with solid coding prep from our [online assessment guide](/blog/how-to-prepare-for-online-assessments-coding-tests), you'll be ready for the full loop.

Share the questions you were asked, or your story drafts for feedback, on the [Reblet feed](/feed) under the Interview topic, and browse open [internships](/jobs/internships) and [new grad roles](/jobs/new-grad) when you're ready to apply.`,
  },
  {
    slug: "embedded-software-engineering-internships-guide",
    title: "Embedded Software and Firmware Internships: Skills, Projects and Where to Apply (2027)",
    seoTitle: "Embedded Software Internships 2027: Firmware Intern Guide",
    description:
      "How to land an embedded software or firmware internship: skills companies test, projects that impress, interview questions and where to find 2027 roles.",
    date: "2026-12-09",
    readTime: "12 min read",
    keywords: [
      "embedded software engineering internship",
      "embedded software engineer intern",
      "firmware internship",
      "embedded systems internship",
      "firmware engineer intern",
      "embedded internships Canada",
      "electrical engineering internship software",
    ],
    faqs: [
      {
        q: "What does an embedded software intern do?",
        a: "Embedded software interns write code that runs on hardware: microcontrollers, sensors, network equipment, storage devices, cars or robots. Typical work includes writing drivers, bringing up new boards, adding features to firmware, writing tests, and debugging with oscilloscopes, logic analysers and debuggers.",
      },
      {
        q: "Which language should I learn for embedded internships?",
        a: "C first, then C++. Most firmware is written in C, and many companies use C++ for higher-level embedded software. Python is useful for test scripts and tooling. Some teams are starting to use Rust, but C remains the core skill employers test.",
      },
      {
        q: "Can electrical or computer engineering students get embedded software internships?",
        a: "Yes, and they're often strong candidates. Embedded roles value an understanding of circuits, signals and hardware interfaces, which electrical, electronics and computer engineering students learn in class. Pair that with solid C programming and one or two hardware projects.",
      },
      {
        q: "What projects help for an embedded internship?",
        a: "Projects on real hardware: a sensor reading over I2C or SPI, a device driver, a small real-time application on an RTOS, a motor controller, or a low-power IoT device. Document what you measured and debugged, not just what it does.",
      },
      {
        q: "Are embedded internships paid less than software internships?",
        a: "Pay varies by company more than by field. Semiconductor, networking and big tech companies often pay embedded interns similarly to their other software interns, while smaller hardware companies may pay less. Check the salary range in each posting.",
      },
    ],
    content: `Embedded software is where code meets the physical world: the firmware in a phone's modem, the controller in an electric car, the drivers in a storage device, the software in a medical monitor. It's a field with steady demand, less competition than general web development internships, and skills that stay valuable for decades.

If you're an electrical, electronics, computer engineering or computer science student who enjoys working close to the hardware, an embedded or firmware internship can be a great first step. This guide covers what the work looks like, the skills companies test, projects that stand out, common interview questions and where to find openings for 2027.

## What embedded software and firmware engineers do

The titles vary (embedded software engineer, firmware engineer, embedded systems developer, device driver developer), but the work usually involves:

- **Writing firmware** for microcontrollers and processors, often in C.
- **Developing drivers** for peripherals like sensors, displays, storage and network chips.
- **Board bring-up:** getting new hardware running for the first time.
- **Real-time systems:** making sure code meets strict timing requirements, often on an RTOS.
- **Low-power design:** making battery-powered devices last longer.
- **Testing and validation:** automated tests on real hardware, often with Python scripts.
- **Debugging** with debuggers, logic analysers and oscilloscopes.

## Where embedded interns work

- **Semiconductor companies** that make chips and the software that runs on them.
- **Storage and networking companies** building drives, routers and switches.
- **Automotive and mobility companies:** electric vehicles, driver assistance, motorsport.
- **Robotics and autonomy:** robots, drones and self-driving systems.
- **Aerospace and defence:** flight software, simulation and mission systems.
- **Consumer electronics, wearables and IoT.**
- **Medical devices,** where safety standards make the work especially careful.

Recent listings on Reblet have included embedded software, firmware and embedded systems internships and co-ops at semiconductor, storage, networking, automotive and robotics companies in both the US and Canada. [Browse current internships](/jobs/internships).

## The skills companies test

### Must-have

- **C programming:** pointers, memory layout, bit manipulation, structs, volatile, static, and the difference between stack and heap.
- **Computer architecture basics:** registers, memory-mapped I/O, interrupts, caches, endianness.
- **Communication protocols:** UART, I2C and SPI at minimum; CAN for automotive roles.
- **Debugging:** using a debugger, reading datasheets, and reasoning about timing.
- **Git and Linux command-line basics.**

### Strong plus

- **C++** for higher-level embedded software.
- **An RTOS** such as FreeRTOS or Zephyr: tasks, queues, semaphores, priorities.
- **Embedded Linux:** device trees, kernel modules, cross-compiling.
- **Python** for test automation and tooling.
- **Electronics fundamentals:** reading schematics, using a multimeter and oscilloscope.

## Projects that stand out

Embedded hiring managers love projects on real hardware, because they show you've dealt with the messy parts: wiring mistakes, timing bugs and datasheets that don't quite match reality.

1. **Sensor driver from scratch.** Read a temperature or motion sensor over I2C or SPI without using a library, by following the datasheet.
2. **RTOS application.** Several tasks sharing data safely with queues and mutexes, with measured timing.
3. **Low-power IoT device.** A battery-powered sensor that sleeps between readings. Measure and report the current draw before and after optimising.
4. **Motor or robot controller.** PWM, encoders and a PID loop.
5. **A bootloader or firmware update mechanism.** Advanced, but impressive.

For each project, write a README covering the hardware, the architecture, what went wrong and how you debugged it, with photos and a short video. Our guide to [side projects that actually get you hired](/blog/side-projects-that-actually-get-you-hired) covers how to present projects well.

## Common interview questions

Expect a mix of C, systems and debugging questions:

- What does the volatile keyword do, and when do you need it?
- How would you set, clear and toggle a specific bit in a register?
- What happens when an interrupt fires? What should and shouldn't you do in an interrupt handler?
- Explain the differences between I2C, SPI and UART. When would you choose each?
- What is a race condition? How do you protect shared data between a task and an interrupt?
- What is the difference between a mutex and a semaphore?
- How would you debug a device that resets randomly?
- Explain big-endian vs little-endian, and write a function to swap the byte order.
- Reverse a linked list, or implement a ring buffer, in C.

You'll often also get one or two standard coding problems. See our guide to [preparing for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests) for the patterns that come up most.

## How to write an embedded resume

- **Put hardware in your project titles:** "STM32 weather station with FreeRTOS", not "Weather project".
- **Name the protocols and tools** you used: I2C, SPI, CAN, oscilloscope, logic analyser, JTAG.
- **Quantify:** "Reduced idle current from 12 mA to 40 uA by adding sleep modes", "Sampled at 1 kHz with under 2% jitter".
- **Include relevant coursework** if you're early in your degree: microprocessors, digital logic, signals, operating systems.

Our [fresher software engineer resume guide](/blog/software-engineer-resume-for-freshers-format-examples) covers formatting and bullet points in detail.

## When to apply

Embedded internships follow the same calendar as other software internships. For summer 2027, many larger companies open between August and November 2026, and others keep posting into early 2027. Canadian co-op roles, including longer 12 to 16 month placements, hire about one term ahead. See [when to apply for summer 2027 internships](/blog/when-to-apply-summer-2027-internships-timeline) for the full timeline.

## Where to find embedded internships

- **Company careers pages** of semiconductor, storage, networking, automotive and robotics companies. Search for "firmware", "embedded" and "co-op".
- **Reblet's job board:** [internships](/jobs/internships), [co-op and other roles in Canada](/jobs) and [remote roles](/jobs/remote), reviewed and updated regularly.
- **Your university co-op portal** if you're in Canada.
- **Referrals.** Hardware teams are often small, and a referral goes a long way. Use our [referral message templates](/blog/how-to-ask-for-a-referral-linkedin-email-templates).
- **The [Reblet feed](/feed),** where students share openings and interview experiences.

## Keep your prep organised

Keep a page for each target company with the role, the skills in the posting, and the questions you were asked. Track applications in one table. The free templates in [Reblet Notes](/notes) cover job applications and interview prep, and code blocks support C and C++ highlighting for your snippets.

## The bottom line

Embedded internships reward depth over breadth: strong C, solid fundamentals, and one or two real hardware projects you can talk about in detail. Build those, apply early, ask for referrals, and you'll stand out in a field where many applicants only have web projects.`,
  },
  {
    slug: "software-engineering-internships-canada-co-op-guide",
    title: "Software Engineering Internships and Co-op in Canada: The Complete 2027 Guide",
    seoTitle: "Software Engineering Internships in Canada 2027: Co-op Guide",
    description:
      "How co-op and internships work in Canada: work terms, when to apply, pay, the best tech cities, tips for international students and where to find roles.",
    date: "2026-12-09",
    readTime: "12 min read",
    keywords: [
      "software engineering internships Canada",
      "co-op Canada software",
      "software developer co-op",
      "internships Toronto",
      "internships Vancouver",
      "stage informatique Montréal",
      "summer 2027 co-op",
    ],
    faqs: [
      {
        q: "What is the difference between co-op and an internship in Canada?",
        a: "Co-op is a structured programme run by your university, where paid work terms (usually four, eight, twelve or sixteen months) alternate with study terms and count toward your degree. An internship is usually a standalone job, often over the summer, that you find yourself. For employers the work is often the same, and many companies use the two words interchangeably.",
      },
      {
        q: "When should I apply for a co-op term in Canada?",
        a: "About one term ahead: September to November for a winter (January to April) term, January to March for a summer (May to August) term, and May to July for a fall (September to December) term. Large companies often start earlier, so begin looking as soon as the previous term starts.",
      },
      {
        q: "How much do software co-op students make in Canada?",
        a: "It varies widely by company and city. Many software co-op listings fall roughly between CA$20 and CA$40 an hour, with large tech companies and finance firms often paying more. Check the posted pay range, which many listings now include.",
      },
      {
        q: "Can international students do co-op in Canada?",
        a: "Often yes, if co-op is a required part of your programme, but you need the right work authorisation, such as a co-op work permit, before starting. Rules change, so confirm your eligibility with your school's international office and Immigration, Refugees and Citizenship Canada (IRCC) before applying.",
      },
      {
        q: "Can I apply to US internships from a Canadian university?",
        a: "Yes, many Canadian students intern in the US. Interns usually need a J-1 visa through a sponsoring programme, and after graduation Canadian citizens may qualify for TN status for some roles. Many large US companies are used to hiring Canadian interns, but check whether the posting supports sponsorship and confirm the current rules before accepting.",
      },
    ],
    content: `Canada has one of the best systems in the world for getting real work experience before you graduate. Co-op programmes at universities across the country let students complete several paid work terms during their degree, and a growing number of tech companies hire interns in Toronto, Vancouver, Montreal, Waterloo, Ottawa and Calgary.

This guide explains how co-op and internships work in Canada, when to apply for 2027 terms, what they pay, which cities to target, what international students should know, and where to find openings.

## Co-op vs internship

| | Co-op | Internship |
| --- | --- | --- |
| Organised by | Your university's co-op office | You, directly with the company |
| Length | 4, 8, 12 or 16 months | Usually about 3 to 4 months in summer |
| Timing | Any term: winter, summer or fall | Mostly summer |
| Counts toward degree | Yes, in co-op programmes | Not usually |
| Where you apply | School portal plus company sites | Company sites and job boards |

For software roles, the work is usually the same. Many students in co-op programmes also apply to roles labelled "intern", and many "internships" accept co-op students. Apply to both.

## The work term calendar

| Work term | Months | Typical application window |
| --- | --- | --- |
| Winter | January to April | September to November |
| Summer | May to August | January to March |
| Fall | September to December | May to July |

Large companies often open earlier than this, especially for summer roles, which are the most competitive. Longer placements (12 to 16 months) are common at semiconductor, telecom and hardware companies and are a great way to get deep experience.

For a month-by-month view including US internships, read [when to apply for summer 2027 internships](/blog/when-to-apply-summer-2027-internships-timeline).

## What co-op and internships pay

Pay depends heavily on the company, city and your year of study:

- **Large tech and finance companies:** often the top of the range, sometimes much higher.
- **Mid-size tech, telecom and engineering firms:** commonly CA$20 to CA$35 an hour.
- **Startups and smaller companies:** wider range, sometimes lower pay with more responsibility.
- **Senior co-op students** (third and fourth year) usually earn more than first-term students.

Many Canadian listings now include a pay range. For example, recent co-op listings on Reblet have shown ranges like CA$22.50 to CA$30.25 an hour for an engineering co-op in Ontario and about CA$54,000 to CA$65,000 a year (annualised) for a software development co-op in Vancouver.

## The best cities for tech co-op and internships

- **Toronto and the GTA:** the largest tech market in Canada, with banks, big tech offices, startups and enterprise software. [See roles in Toronto](/jobs/in/toronto).
- **Waterloo region:** a hub built around the University of Waterloo's co-op programme, with many startups and larger tech offices.
- **Vancouver:** strong in gaming, SaaS, clean tech and big tech offices. [See roles in Vancouver](/jobs/in/vancouver).
- **Montreal:** AI research, gaming and aerospace. Many roles are bilingual, and French job posts use the word "stage" for internship. [See roles in Montreal](/jobs/in/montreal).
- **Ottawa:** telecom, networking, government technology and e-commerce.
- **Calgary and Edmonton:** energy technology, fintech and a growing startup scene.

Remote internships exist too, though many companies prefer at least some time in the office for students. [See remote roles](/jobs/remote).

## How to stand out

### Your resume

- One page, with projects near the top if you have little work experience.
- Bullet points with numbers: what you built, how, and the result.
- Match the language of the posting (honestly).

See our [software engineer resume guide](/blog/software-engineer-resume-for-freshers-format-examples) for examples.

### Your projects

Two or three solid projects beat ten tutorials. For hardware-heavy employers, see our [embedded software internship guide](/blog/embedded-software-engineering-internships-guide).

### Your profile

Recruiters click your LinkedIn and GitHub. [Rate your profile](/rank) to get an AI score with specific suggestions before you apply.

### Referrals

A referral can get your application read quickly. Ask upper-year students who've worked at a company, and use our [referral templates](/blog/how-to-ask-for-a-referral-linkedin-email-templates).

## The interview process

Most Canadian software co-op interviews are shorter than full-time loops:

- **Online assessment** at some larger companies: two or three coding problems. See [how to prepare for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests).
- **One or two interviews** mixing technical questions, a discussion of your projects and behavioural questions.
- **School portal rankings** at some universities, where you and employers rank each other after interviews.

Prepare a few STAR stories using our [behavioral interview guide](/blog/behavioral-interview-questions-software-engineers-star-answers).

## Tips for international students

- **Check work authorisation early.** Co-op students usually need a co-op work permit in addition to a study permit before starting a work term. Confirm the current rules with your school's international office and IRCC.
- **Get a Social Insurance Number (SIN)** before your first day; employers need it to pay you.
- **Read postings carefully.** Some roles, especially in government and defence, require citizenship or security clearance.
- **Build Canadian references.** A strong first co-op makes the next one much easier.

## Using co-op terms to plan your career

Each work term is a chance to try something different: backend, frontend, data, embedded, mobile, or infrastructure. Many students do their first term at a smaller company, then move to larger companies or the US for later terms. A strong final co-op often turns into a full-time return offer, which is the easiest path to a new grad job.

## Track every application

Co-op season means dozens of applications across your school portal and company sites at once. Keep one tracker:

| Company | Role | Term | Source | Applied | Status |
| --- | --- | --- | --- | --- | --- |
| Example Systems | Software Developer Co-op | Summer 2027 | School portal | 15 Jan | Interview |
| Example Labs | Firmware Intern (12 months) | May 2027 | Company site | 20 Jan | Applied |

The free Job applications template in [Reblet Notes](/notes) gives you this table plus a follow-up checklist.

## Where to find openings

- Your university's co-op portal.
- Company careers pages, filtered for "co-op", "intern" or "stage".
- [Reblet's internships page](/jobs/internships), which lists reviewed software, data, ML and embedded roles in Canada and the US, plus city pages for [Toronto](/jobs/in/toronto), [Vancouver](/jobs/in/vancouver) and [Montreal](/jobs/in/montreal).
- The [Reblet feed](/feed), where students share openings, offers and interview experiences.

## The bottom line

Canada's co-op system is a huge advantage: several paid terms of real experience before you graduate. Learn the calendar, apply one term ahead, target the right cities, and treat every work term as a step toward the job you want after graduation.`,
  },
  {
    slug: "new-grad-software-engineer-jobs-2027-how-to-get-hired",
    title: "New Grad Software Engineer Jobs 2027: When They Open, Where to Apply and How to Get Hired",
    seoTitle: "New Grad Software Engineer Jobs 2027: How to Get Hired",
    description:
      "2027 new grad software engineer roles: when applications open, where to find them, how hiring works, and a plan if you're applying late.",
    date: "2026-12-09",
    readTime: "13 min read",
    keywords: [
      "new grad software engineer 2027",
      "software engineer new grad 2027",
      "new grad 2027",
      "new grad swe jobs",
      "entry level software engineer jobs",
      "university graduate software engineer",
      "return offer",
    ],
    faqs: [
      {
        q: "When do new grad 2027 software engineer applications open?",
        a: "Most large companies open 2027 new grad roles between August and November 2026, often right after their summer interns receive return offers. Many mid-size companies and startups hire later, from winter through spring 2027 and even after graduation.",
      },
      {
        q: "Is it too late to apply for new grad roles in December or the new year?",
        a: "No. Plenty of companies keep hiring new grads through the spring, and many startups hire close to the start date because they can't plan a year ahead. Focus on recently posted roles, referrals and companies that hire on a rolling basis.",
      },
      {
        q: "What's the difference between new grad and entry-level roles?",
        a: "New grad roles are designed for people graduating in a specific year, often with a fixed start date and a cohort of other new hires. Entry-level roles are open to anyone with little experience, start any time, and may expect you to ramp up more independently. Apply to both.",
      },
      {
        q: "Do I need an internship to get a new grad job?",
        a: "It helps a lot, especially a return offer from a summer internship, but it isn't required. Strong projects, open-source work, research, part-time development jobs and good interview preparation can get you hired without one.",
      },
      {
        q: "How many applications does it take to get a new grad offer?",
        a: "It varies widely. Many new grads send dozens of applications and get a handful of interviews. Referrals and applying in the first days after a role is posted improve your odds much more than sending hundreds of untargeted applications.",
      },
    ],
    content: `If you're graduating in 2027, the new grad hiring season is already underway. Some of your classmates have return offers from summer internships, big companies have opened their university graduate programmes, and startups are starting to post roles for next year.

This guide explains how new grad hiring works, when roles open, where to find them, what the interview process looks like, how to compare offers, and what to do if you're starting late.

## What "new grad" means

New grad (also "university graduate", "early career" or "graduate software engineer") roles are full-time positions for people finishing a bachelor's or master's degree in a specific year. They usually:

- Start in summer or fall after graduation, sometimes with flexible dates.
- Hire in a cohort, with structured onboarding and mentorship.
- Have standardised interviews and pay bands.

Entry-level roles are similar but not tied to a graduation year. They're open year-round and often at smaller companies. Apply to both.

## When new grad roles open

| Time | What happens |
| --- | --- |
| July to September 2026 | Summer interns receive return offers; quant firms and some big tech open new grad roles |
| August to November 2026 | Most large tech companies open 2027 new grad applications |
| November 2026 to February 2027 | Interviews peak; mid-size companies open roles |
| January to May 2027 | Startups and smaller companies hire; late openings from big companies |
| After graduation | Entry-level roles continue year-round |

Most roles are reviewed on a rolling basis, so applying in the first week or two after a role opens makes a real difference.

## The best path: a return offer

The single most reliable route into a new grad role is converting a summer internship. Many large companies fill a large share of their new grad headcount with former interns. If you're interning before graduation:

- Treat the internship like a long interview. Ship your project, ask for feedback early, and write good documentation.
- Tell your manager early that you're interested in returning.
- Ask what a strong intern looks like on the team and aim for it.

If you don't have an internship, don't panic. Plenty of new grads are hired without one.

## Where to find 2027 new grad roles

- **Company careers pages.** Search for "new grad", "university graduate", "early career", "2027" and "entry level".
- **[Reblet's new grad jobs page](/jobs/new-grad)** lists full-time roles for recent grads in every country and remote, many with posted salary ranges.
- **LinkedIn job alerts and hiring posts.** Read our guide on [using LinkedIn for software jobs](/blog/how-to-use-linkedin-for-swe-jobs).
- **University career fairs and your career centre.**
- **Referrals** from alumni and former internship teammates. See our [referral templates](/blog/how-to-ask-for-a-referral-linkedin-email-templates).
- **The [Reblet feed](/feed),** where students share new openings, interview experiences and offers.

## The typical hiring process

1. **Application** with your resume, sometimes a short form.
2. **Online assessment:** two to four coding problems in 60 to 120 minutes. See [how to prepare for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests).
3. **Recruiter call:** your background, interests, location and timeline.
4. **Technical interviews:** usually two to four rounds of coding, sometimes with a basic system design or debugging round.
5. **Behavioural interview:** teamwork, conflict, failure and motivation. See our [behavioral interview guide](/blog/behavioral-interview-questions-software-engineers-star-answers).
6. **Team matching** at some large companies, before or after the offer.
7. **Offer,** usually with a deadline of one to four weeks.

The full process often takes three to eight weeks from application to offer.

## How to prepare in 8 weeks

| Weeks | Focus |
| --- | --- |
| 1 to 2 | Resume, profiles and target list; arrays, hashing, two pointers, sliding window |
| 3 to 4 | Trees, graphs, heaps, binary search; start applying and asking for referrals |
| 5 to 6 | Dynamic programming, mixed timed practice; mock interviews with friends |
| 7 to 8 | Behavioural stories, system design basics, company-specific practice |

Before applying, polish your resume with our [resume guide](/blog/software-engineer-resume-for-freshers-format-examples) and [rate your profile](/rank) so your LinkedIn and GitHub back it up.

## Comparing new grad offers

When offers arrive, compare:

- **Base salary, stock, bonus and signing bonus,** in year one and over four years.
- **Location, cost of living and taxes.**
- **The team and what you'll learn** in your first year.
- **Mentorship and onboarding,** which matter a lot in your first job.
- **Stability,** especially at early-stage startups.

Our [new grad salary guide](/blog/new-grad-software-engineer-salary-guide-2027) explains total compensation, typical ranges and how to negotiate politely.

## If you're starting late

It's common to reach December or January without an offer. Here's a plan:

1. **Apply to recently posted roles first.** Sort by newest on [Reblet's new grad page](/jobs/new-grad).
2. **Ask for five referrals a week.** Referrals cut through the queue.
3. **Widen your search:** entry-level roles, mid-size companies, non-tech companies with strong engineering teams, and contract-to-hire roles.
4. **Keep your skills sharp** with timed practice twice a week, so you're ready when interviews come.
5. **Keep building.** A new project or open-source contribution gives you something fresh to talk about.
6. **Look after yourself.** Late searches are stressful. Share wins and setbacks with others going through the same thing on the [Reblet feed](/feed).

## Track your search

New grad hiring means many parallel processes with different deadlines. Use one tracker with company, role, date applied, status, next step and offer deadline. The free Job applications template in [Reblet Notes](/notes) gives you a ready-made table. For a full system with an offer comparison sheet, see our [placement prep templates guide](/blog/placement-preparation-plan-notes-templates).

## The bottom line

New grad hiring rewards starting early, applying fast, using referrals and preparing for a predictable process. If you have an internship, aim for the return offer. If you don't, apply widely, practise consistently and keep going. Most people who stay organised and keep interviewing get there.

[Browse new grad software engineer jobs on Reblet](/jobs/new-grad), updated regularly with reviewed roles.`,
  },
  {
    slug: "machine-learning-ai-internships-2027-guide",
    title: "Machine Learning and AI Internships 2027: Roles, Skills and How to Get One",
    seoTitle: "Machine Learning and AI Internships 2027: How to Get One",
    description:
      "How to land a machine learning or AI internship in 2027: the different ML roles, skills and projects companies want, interview questions and where to apply.",
    date: "2026-12-09",
    readTime: "13 min read",
    keywords: [
      "machine learning internship",
      "AI internship",
      "ML engineer intern",
      "AI scientist intern",
      "machine learning internship 2027",
      "AI internships for undergraduates",
      "research internship machine learning",
    ],
    faqs: [
      {
        q: "Can undergraduates get machine learning internships?",
        a: "Yes, especially ML engineering, data and applied AI roles, which value strong software skills plus ML fundamentals. Research scientist internships more often ask for a master's or PhD and publications, so undergraduates usually have better odds with engineering-focused ML roles.",
      },
      {
        q: "What's the difference between an ML engineer intern and a research scientist intern?",
        a: "ML engineer interns build and ship systems around models: data pipelines, training infrastructure, evaluation, serving and performance. Research scientist interns explore new methods and often aim to publish. Engineering roles test coding heavily; research roles test ML depth and research experience.",
      },
      {
        q: "Which skills do I need for an AI internship?",
        a: "Strong Python, data structures and algorithms, linear algebra, probability and statistics, and hands-on experience with a framework like PyTorch. For many current roles, experience with large language models, evaluation, retrieval or GPU performance is a strong plus.",
      },
      {
        q: "What projects help for a machine learning internship?",
        a: "Projects that go beyond following a tutorial: fine-tuning and properly evaluating a model on a real problem, building a retrieval-augmented application with measured quality, reproducing a paper's result, or speeding up training or inference with measured gains.",
      },
      {
        q: "Are machine learning internship interviews different from software interviews?",
        a: "They usually include the same coding rounds as software internships, plus one or more ML rounds: fundamentals (bias and variance, overfitting, metrics), a discussion of your projects, and sometimes ML system design or implementing a simple model from scratch.",
      },
    ],
    content: `AI is the hottest area in tech hiring, and internships at AI labs, chip companies and product teams building with large language models are some of the most sought-after roles for students. They're also some of the most confusing: titles vary wildly, requirements range from "strong Python" to "first-author papers at top conferences", and the interview process differs by role.

This guide explains the different kinds of machine learning and AI internships, what each one asks for, which skills and projects make you competitive, what interviews look like, and where to find 2027 openings.

## The main types of ML and AI internships

| Role | What you'd do | Who it suits |
| --- | --- | --- |
| Machine learning engineer intern | Train, evaluate and deploy models; build data and training pipelines | Strong software engineers with ML fundamentals |
| AI or LLM engineer intern | Build products and tools on top of large language models; evaluation, retrieval, agents | Software engineers who've built with LLMs |
| Research scientist intern | Explore new methods, run experiments, often publish | Master's and PhD students with research experience |
| Applied scientist intern | Apply research methods to product problems | Graduate students and strong undergraduates |
| ML infrastructure or performance intern | GPU kernels, distributed training, inference speed, compilers | Systems programmers comfortable with C++ and performance work |
| Data science intern | Analysis, experimentation, modelling for product decisions | Students strong in statistics and SQL |

Recent listings on Reblet have included roles like machine learning engineer intern, AI scientist intern (master's or PhD), AI performance engineer intern, AI research intern and ML engineering intern at AI labs, AI chip companies, autonomous driving companies, gaming studios and consumer apps. [Browse current internships](/jobs/internships).

## Skills companies look for

### Foundations

- **Python,** written cleanly, plus solid data structures and algorithms.
- **Maths:** linear algebra, probability, statistics and basic calculus.
- **ML fundamentals:** supervised vs unsupervised learning, overfitting, regularisation, bias and variance, evaluation metrics, train and test splits.

### Practical skills

- **PyTorch** (most common in research and AI labs) or another deep learning framework.
- **Data handling:** pandas, SQL and cleaning messy real-world data.
- **Experiment tracking and evaluation:** knowing whether a change actually helped.
- **LLM skills** for many current roles: prompting, fine-tuning, retrieval-augmented generation, evaluation and safety checks.

### Systems skills (for infrastructure and performance roles)

- C++ and an understanding of GPUs and memory.
- Distributed training, model parallelism, and inference optimisation.
- Profiling and measuring performance.

## Projects that stand out

Many applicants have the same course projects and Kaggle notebooks. Stand out with projects that show judgment and measurement:

1. **Fine-tune and evaluate a model on a real problem.** Define a metric, build a baseline, and show how much your approach improves on it.
2. **Build a retrieval-augmented app** over a real document set, with an evaluation of answer quality, not just a demo.
3. **Reproduce a paper's key result** and write up what matched and what didn't.
4. **Speed something up:** make training or inference faster or cheaper and report the before and after numbers.
5. **Contribute to an open-source ML library,** even with small fixes or documentation.

For each project, write a clear README with the problem, data, approach, evaluation and results, and pin it on your GitHub. [Rate your profile](/rank) to see how your GitHub and portfolio come across to recruiters.

## What ML interviews look like

Most ML internship processes include:

- **Coding rounds,** the same as software internships. Don't skip DSA prep. See [how to prepare for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests).
- **ML fundamentals:** explain overfitting and how to detect it, precision vs recall, why you'd choose one loss function over another, how gradient descent works.
- **Project deep dive:** why you made each decision, what didn't work, how you evaluated it.
- **Implementation:** write a simple model, attention, k-means or logistic regression from scratch.
- **ML system design** (for some roles): design a recommendation or search ranking system, including data, features, training, evaluation and serving.
- **Behavioural questions:** see our [behavioral interview guide](/blog/behavioral-interview-questions-software-engineers-star-answers).

### Sample questions

- How would you handle a heavily imbalanced dataset?
- Your model does well on validation data but poorly in production. What could cause this?
- Explain how a transformer's attention works.
- How would you evaluate an LLM-based customer support assistant?
- What's the difference between L1 and L2 regularisation?

## Undergraduate vs graduate students

- **Undergraduates:** target ML engineering, AI engineering, data and infrastructure roles. Emphasise software skills plus one or two strong ML projects.
- **Master's students:** most ML engineering and applied scientist roles are open to you; a thesis or research project helps a lot.
- **PhD students:** research scientist internships, where publications, a clear research direction and strong references matter most.

Read each posting's requirements carefully. Many AI scientist and research roles explicitly require a master's or PhD.

## When to apply

ML internships follow the same calendar as software internships: many open between August and November for the next summer, and others keep appearing into spring. Research internships often hire earlier and sometimes through direct contact with researchers. See [when to apply for summer 2027 internships](/blog/when-to-apply-summer-2027-internships-timeline).

## Where to find ML and AI internships

- **AI lab and AI chip company careers pages,** which often post internships in the autumn.
- **Big tech university programmes,** where ML roles sit alongside software internships.
- **[Reblet's internships page](/jobs/internships),** which includes ML, AI, data and research internships from company career pages.
- **Professors and research groups,** for research-heavy roles.
- **Referrals** from people on ML teams. Use our [referral templates](/blog/how-to-ask-for-a-referral-linkedin-email-templates).
- **The [Reblet feed](/feed),** where students share openings and interview experiences.

## Stay organised

Track every application, the skills each posting asks for, and the questions you were asked in one place. [Reblet Notes](/notes) has free templates for job applications and interview prep, code blocks with Python highlighting for your snippets, and drawings for sketching model architectures and system designs.

## The bottom line

The best ML and AI internship candidates combine strong software engineering with real, well-evaluated ML projects. Pick the role type that matches your background, build one or two projects that show judgment and measurement, prepare for both coding and ML rounds, and apply early. The field moves fast, and so do the openings.`,
  },
  {
    slug: "free-notion-alternative-for-students",
    title: "Free Notion Alternative for Students: Notes, To-Do Lists and Job Trackers in One Place",
    seoTitle: "Free Notion Alternative for Students: Notes, To-Dos, Trackers",
    description:
      "A free Notion alternative for students: Reblet Notes has pages, to-do lists, tables, code blocks, drawings, AI help and a job tracker in one place.",
    date: "2026-12-07",
    readTime: "12 min read",
    keywords: [
      "free Notion alternative for students",
      "Notion alternative India",
      "free note taking app for students",
      "notes app for engineering students",
      "to-do list app for students",
      "job application tracker template",
      "placement preparation notes",
      "Reblet Notes",
    ],
    faqs: [
      {
        q: "Is Reblet Notes really free?",
        a: "Yes. Reblet Notes is free for students and new grads. You sign in with your Reblet account and get pages, sub-pages, to-do lists, tables, code blocks, drawings, AI writing help and public share links without paying. [Open Reblet Notes](/notes) to start.",
      },
      {
        q: "Is Reblet Notes a good Notion alternative for students?",
        a: "For personal study notes, to-do lists, DSA tracking and job or placement trackers, yes. It covers the blocks students use most in Notion: pages inside pages, checklists, tables, toggles, callouts, code and embeds. It does not have Notion-style databases with filters and multiple views, or team workspaces where several people edit the same page, so a club or startup that depends on those should stay on Notion.",
      },
      {
        q: "Can I use Reblet Notes on my phone?",
        a: "Yes. Reblet Notes runs in the browser, so you can open it on a laptop or on your phone. On a small screen the page list slides in from the side, and the editor works the same way.",
      },
      {
        q: "Does Reblet Notes have AI?",
        a: "Yes. Select text to improve the writing, fix spelling and grammar, make it shorter, longer, simpler, more professional or more casual, summarise it, find action items, explain it or translate it (including into Hindi, Tamil and Telugu). On a whole page you can ask AI to continue writing, summarise the page or pull out action items, or ask it anything.",
      },
      {
        q: "Can I share my notes with friends?",
        a: "Yes. Turn on Share to web for any page to get a public link that anyone can open and read, even without an account. You can also send a page directly to people who follow you back on Reblet.",
      },
      {
        q: "Can I import my Notion pages into Reblet Notes?",
        a: "There is no one-click Notion import today. Most students find it quicker to start fresh from a built-in template, such as Job applications, Interview prep or LeetCode tracker, and paste in only what they still use. Going the other way, any Reblet page can be exported as a Markdown file from the page menu.",
      },
      {
        q: "Can I draw diagrams in my notes?",
        a: "Yes. Type /drawing to add a hand-drawn sketch (powered by Excalidraw) anywhere on a page, or turn a whole page into a drawing. It works well for system design diagrams, ER diagrams, flowcharts, circuits and quick whiteboard-style explanations.",
      },
    ],
    content: `Every engineering student hits the same point. Your notes are in Google Docs, your to-do list is in WhatsApp "Message yourself", your DSA progress is a half-filled Excel sheet, the off-campus companies you applied to are in your email, and the one Notion workspace you set up in first year has twelve empty templates in it.

Notion is a great tool, and plenty of students love it. But a lot of people try it, spend a weekend building the perfect dashboard, and then stop opening it. If that sounds familiar, you don't need a more powerful tool. You need a simpler one that already fits what students actually do: study, prepare for placements, and apply to jobs.

This guide walks through [Reblet Notes](/notes), a free Notion alternative built for students and new grads. We'll cover what it can do, how it compares to Notion and Google Docs, how to set up a workspace that you'll still be using in placement season, and where Notion is still the better choice.

## The short version

- **Reblet Notes is free.** Sign in with your Reblet account and start writing. No trial, no paid AI add-on.
- **It has the blocks you actually use:** pages inside pages, to-do lists, tables, toggles, callouts, code blocks with highlighting, images, videos, YouTube embeds and hand-drawn diagrams.
- **AI is built in.** Improve or fix your writing, make it shorter or longer, summarise a page, explain a concept, continue writing or translate into Hindi, Tamil, Telugu and more.
- **Any page can be shared with a public link,** so you can send your DSA sheet or interview notes to friends in one click.
- **It lives next to your job search.** The same account gives you a [student community feed](/feed), [reviewed software jobs](/jobs) and an [AI profile rating](/rank).

## What students actually need from a notes app

Before comparing tools, it helps to be honest about what you'll use. Most students need five things, and almost nothing else:

1. A place to write lecture and study notes that is faster than a Word document.
2. To-do lists with checkboxes, so the plan for the week is in one spot.
3. Simple tables, for things like a DSA tracker, an application tracker or a timetable.
4. Code blocks that keep indentation and highlight syntax, for programming notes and interview prep.
5. A way to share a page with a friend, a study group or a senior who's helping you.

If a tool makes those five things easy, you'll keep using it. Everything else (complex databases, formulas, automations, dashboards with ten linked views) is nice to have and is usually the reason people abandon their setup.

## What is Reblet Notes?

Reblet is a free platform for students and new grads in tech. It has a community feed where students share experiences and questions, a job board with roles from company career pages in every country and remote, and Notes, a page-based writing space that works a lot like Notion.

You open [Reblet Notes](/notes), sign in, and start with a blank page or a template. Each page has a title, an optional emoji icon and a body made of blocks. Press / on an empty line and a menu opens with every block you can add. Pages can live inside other pages, so you can build a tree like "Placements → DSA → Graphs" without any setup.

## Everything you can put on a page

Here's the full list of blocks in the / menu and what students tend to use each one for:

| Block | What it does | Good for |
| --- | --- | --- |
| Text and headings (H1, H2, H3) | Normal writing with three heading sizes | Lecture notes, summaries, essays |
| Page | A page inside the current page | Subjects, units, companies, topics |
| To-do list | Checkboxes you can tick off | Weekly plans, revision lists, interview checklists |
| Bulleted and numbered lists | Plain lists | Steps, formulas, key points |
| Toggle list | Content hidden under a clickable line | Flashcards, HR answers, hints for problems |
| Quote | An indented quote | Definitions, feedback from interviews |
| Callout | A highlighted box with an emoji | Tips, warnings, deadlines |
| Divider | A horizontal line | Separating sections |
| Image | Upload a photo or screenshot | Whiteboard photos, diagrams from slides |
| Video | Upload a video that plays in the page | Short recordings, demos |
| YouTube | Embed a YouTube video | Lectures, DSA explanations, mock interviews |
| Drawing | A hand-drawn sketch (Excalidraw) | System design, ER diagrams, flowcharts, circuits |
| Table | Rows and columns | DSA tracker, job tracker, timetable, offer comparison |
| Code | Code with syntax highlighting | DSA solutions, SQL queries, snippets |
| Today's date | Inserts the date | Daily logs, standup notes |
| Ask AI | Opens the AI writing helper | Summaries, rewrites, explanations |

You can also format text with bold, italic, underline, strikethrough, inline code, links, nine text colours and nine highlight colours, and drag any block to move it around the page.

## Pages inside pages: organise a whole semester

The single most useful thing in a Notion-style tool is nesting. Instead of one giant document per subject, you get a tree.

In Reblet Notes, type /page inside any page to create a sub-page right there, or hover over a page in the sidebar and press + to add one inside it. The sidebar shows the whole tree, and a page's path is shown at the top so you never get lost.

A setup that works well for an engineering student:

- **Semester 5** with one page per subject (DBMS, Operating Systems, Computer Networks, Compiler Design), and inside each subject one page per unit.
- **Placements** with pages for DSA, Core subjects, Aptitude, Resume and HR answers.
- **Applications** with a single tracker table and one page per company you're interviewing with.
- **Projects** with one page per project: what it does, the stack, what you'd say about it in an interview.
- **Personal** for the weekly plan, reading list and anything else.

Pin the pages you open every day with Add to favorites, and they'll sit at the top of the sidebar. Use Search in the sidebar to jump to any page by name.

On the right of a page (on a wide screen) there's an "About this page" panel with an outline built from your headings, the pages inside the current page, and details like when it was created, last edited, the word count and whether it's shared. For long unit notes, the outline is the fastest way to jump to a topic before an exam.

## To-do lists that you'll actually use

To-do lists are where most productivity setups fail: they're either too complicated or buried somewhere you never look.

Type /todo (or pick To-do list from the menu) and you get a checklist. Items can be nested, so "Revise Operating Systems" can hold "Deadlocks", "Paging" and "Scheduling" underneath it.

A few patterns that work:

- **One weekly page.** Use the built-in Weekly plan template: goals for the week at the top, then a short list for each weekday, and a Wins section at the end. Duplicate it every Sunday from the page menu.
- **Checklists inside notes.** Put a small to-do list at the end of each unit page ("Solve last 3 years' questions", "Make a formula sheet") so revision tasks live next to the content they're about.
- **Interview day checklists.** The Interview prep template ends with a "Day before" list: re-read the job post, test camera and mic, prepare a quiet room. Small, boring, and exactly what people forget.

## Tables for trackers: jobs, DSA and timetables

You don't need a spreadsheet for most student tracking. A simple table in a page is easier to keep updated because it sits next to your notes.

Type /table for a 3 by 3 table with a header row, then add rows and columns as you go. Columns can be resized by dragging.

The built-in Job applications template starts with a tracker like this:

| Company | Role | Status | Applied | Next step |
| --- | --- | --- | --- | --- |
| Example Labs | SDE Intern | Applied | 2 Dec | Wait for OA |
| Example Corp | Graduate Engineer Trainee | OA done | 28 Nov | Prepare for technical round |
| Example Systems | Backend Intern | Rejected | 15 Nov | Ask for feedback |

Below the table is a "Follow-ups this week" checklist. Update the status column every time you hear back, and you'll always know what's waiting on you. If you're applying off-campus, this one table will save you from applying to the same role twice or missing an online assessment deadline.

When you're ready to fill it, [browse reviewed software roles on Reblet](/jobs), including [internships](/jobs/internships) and [new grad roles](/jobs/new-grad).

## Code blocks for DSA and programming notes

Pasting code into Google Docs destroys indentation. Reblet Notes has proper code blocks: type /code, pick a language, and it's highlighted as you type. Tab indents instead of jumping out of the block.

Languages available: plain text, JavaScript, TypeScript, Python, Java, C++, C, C#, Go, Rust, Kotlin, Swift, SQL, Shell, JSON, CSS, HTML, YAML and Markdown.

The built-in LeetCode tracker template combines a problems table (problem, difficulty, pattern, solved, notes), a checklist of patterns to review (sliding window, two pointers, binary search on the answer, topological sort) and a Python code block to start from. A good habit: for every problem you couldn't solve on your own, add a toggle with the key idea hidden inside it, so you can test yourself later without seeing the answer.

## Hand-drawn diagrams for system design and core subjects

Some things are much easier to understand as a picture: a database schema, a TCP handshake, a process state diagram, or a system design for a URL shortener.

Type /drawing to add a sketch right inside the page. It opens a full canvas powered by Excalidraw with shapes, arrows, text and freehand drawing, and the page shows a preview of it. You can also turn a whole empty page into a drawing from the page menu, which is handy for a system design whiteboard.

Drawings are shared along with the page, so you can send a friend your hand-drawn system design notes as easily as a text page.

## AI help that's built in, not an extra subscription

Select any text and open the AI menu to:

- Improve writing
- Fix spelling and grammar
- Make shorter or make longer
- Simplify language
- Make it professional or make it casual
- Summarize
- Find action items
- Explain this
- Translate (into Hindi, Tamil, Telugu, Spanish, French, German, Chinese, Japanese, Korean, Portuguese, Arabic or English)

With nothing selected, you can ask AI to continue writing, summarise the whole page or find action items on it, or type any question. You see the answer first and then choose whether to replace the text or insert it.

Ways students use it:

- **Explain this** on a dense paragraph from your OS notes before an exam.
- **Summarize this page** on long lecture notes to make a one-page revision sheet.
- **Make it professional** on a cold email or LinkedIn message to a recruiter.
- **Fix spelling and grammar** on your "Tell me about yourself" answer.
- **Translate** a tricky concept into Hindi, Tamil or Telugu if it's easier to understand in your own language first.

AI is a helper, not a substitute for doing the problems. Use it to understand and to clean up writing, not to skip the practice.

## Share any page with a link

Open the Share menu on a page and turn on Share to web. You get a public link that anyone can open and read, without signing up, and it covers the pages inside that page too. So sharing your Placements page shares the whole prep folder. Turn it off when you no longer want the page public.

This is useful when:

- Your study group splits up the syllabus and each person writes notes for a few units.
- A senior asks to see your resume notes or prep plan so they can give feedback.
- You want to post your DSA sheet or system design notes on LinkedIn.

You can also send a page straight to people who follow you back on Reblet from the same menu. People who open a shared page can read it but can't edit your copy.

## Templates to start with

When you create a page, you can pick from five built-in templates:

- **Job applications:** a tracker table plus a follow-ups checklist.
- **Interview prep:** research on the company, your stories in toggles (a project you're proud of, a disagreement, a hard bug), questions to ask them and a day-before checklist.
- **LeetCode tracker:** problems table, patterns to review and a starter code block.
- **Meeting notes:** date, attendees, agenda, notes and action items.
- **Weekly plan:** goals, a to-do list for each weekday and a wins section.

For a complete placement system (a DSA plan, an off-campus application tracker and an offer comparison sheet), read our guide on [how to organise placement prep with notes templates](/blog/placement-preparation-plan-notes-templates).

## Reblet Notes vs Notion vs Google Docs vs Keep

An honest comparison of what matters to students:

| Feature | Reblet Notes | Notion | Google Docs | Google Keep |
| --- | --- | --- | --- | --- |
| Free for students | Yes | Free plan, education plans vary | Yes | Yes |
| Pages inside pages | Yes | Yes | No (folders only) | No |
| To-do lists | Yes | Yes | Basic checklists | Yes |
| Tables | Simple tables | Databases with views and filters | Yes | No |
| Code blocks with highlighting | Yes, 19 languages | Yes | No | No |
| Hand-drawn diagrams | Yes, Excalidraw | Basic drawing via embeds | Basic drawing tool | Simple sketches |
| AI writing help | Included | Depends on plan | Depends on plan | No |
| Share with a public link | Yes | Yes | Yes | No |
| Real-time team editing | No | Yes | Yes | Shared notes |
| Job board and student community | Yes, same account | No | No | No |

Plans and features of other tools change often, so check their own pricing pages for the latest. The point of the table isn't that one tool wins everything. It's that Reblet Notes covers what students use every day, for free, next to the job search itself.

## When Notion is still the better choice

Be honest with yourself about what you need. Stay on Notion (or use it alongside Reblet Notes) if:

- Your club, fest team or startup edits the same pages together in real time.
- You rely on databases with filters, sorts, board and calendar views, relations or formulas.
- You use integrations that connect Notion to other apps.

If what you really need is personal notes, checklists, a DSA tracker and an application tracker, a simpler tool you open every day beats a powerful one you set up once.

## Set up your workspace in 10 minutes

1. Open [Reblet Notes](/notes) and sign in.
2. Create a page called Placements and give it an icon.
3. Inside it, add a page from the LeetCode tracker template and one from the Job applications template.
4. Create a Semester page with one sub-page per subject.
5. Create this week's page from the Weekly plan template and fill in three goals.
6. Add Placements and this week's plan to favorites.
7. Share one page (your DSA tracker works well) with a friend who's preparing too, and ask for theirs.

## Habits that keep a notes app useful

- **Write first, organise later.** Dump notes into the right subject page and clean them up once a week. Don't design before you write.
- **Keep one tracker per thing.** One applications table, one DSA table. Many small trackers become nobody's tracker.
- **Review on Sunday.** Tick off the week, duplicate the weekly plan, update the application statuses.
- **Use toggles for active recall.** Put the question on the toggle and the answer inside it.
- **Archive, don't hoard.** Move old pages to the trash when you're done with them. You can restore anything from the trash if you need it later.
- **Export what matters.** Before graduating, export important pages as Markdown from the page menu so you have an offline copy.

## Where to go from here

Notes work best when they're connected to what you're working towards. Once your workspace is set up:

- [Read the placement prep templates guide](/blog/placement-preparation-plan-notes-templates) to build your DSA plan, application tracker and offer comparison sheet.
- [Ask questions and share your prep on the Reblet feed](/feed). Other students are preparing for the same rounds.
- [Rate your profile](/rank) to see how your GitHub, LinkedIn and portfolio come across before you apply.
- [Browse reviewed software jobs](/jobs) and add the ones you apply to straight into your tracker.

[Open Reblet Notes](/notes) and make your first page. It's free, and it takes less time than reading this post did.`,
  },
  {
    slug: "placement-preparation-plan-notes-templates",
    title: "How to Organise Placement Prep with Notes Templates: DSA Plan, Application Tracker and Offer Comparison",
    seoTitle: "Placement Prep Templates: DSA Plan, Tracker, Offer Sheet",
    description:
      "Organise campus and off-campus placement prep with free notes templates: a 12-week DSA plan, an application tracker and an offer comparison sheet.",
    date: "2026-12-07",
    readTime: "15 min read",
    keywords: [
      "placement preparation plan",
      "placement preparation template",
      "DSA preparation plan",
      "off-campus job application tracker",
      "offer comparison sheet",
      "CTC vs in-hand salary",
      "campus placement preparation for engineering students",
      "interview preparation notes",
    ],
    faqs: [
      {
        q: "When should I start preparing for campus placements?",
        a: "Ideally six months before the first drive. At many Indian colleges, internship drives happen in the third year and full-time drives start around the seventh semester, so the summer before final year is the latest comfortable start. If you have less time, follow the 12-week DSA plan in this guide and focus on the most common patterns first.",
      },
      {
        q: "How many DSA problems should I solve for placements?",
        a: "There's no magic number, but around 150 to 250 well-understood problems covering every major pattern is enough for most service and product company rounds. Understanding why a pattern works matters far more than the count. Track each problem with its pattern and revisit the ones you couldn't solve on your own.",
      },
      {
        q: "Is there a free placement preparation template?",
        a: "Yes. Reblet Notes is free and includes built-in Job applications, Interview prep, LeetCode tracker and Weekly plan templates. This guide shows how to combine them into a full placement system with a DSA plan, application tracker and offer comparison sheet. [Open Reblet Notes](/notes) to start.",
      },
      {
        q: "How do I track off-campus job applications?",
        a: "Use one table with a row per application and columns for company, role, source, date applied, status, OA or interview date, next step and contact. Update the status the day you hear back and review the table every Sunday. The Job applications template in Reblet Notes gives you a ready-made version.",
      },
      {
        q: "How do I compare two job offers in India?",
        a: "Don't compare CTC numbers alone. Break each offer into fixed pay, variable pay, joining bonus, stocks or ESOPs, benefits and any bond or service agreement, then estimate the monthly in-hand salary and the cost of living in each city. Add the role, tech stack, team and growth, and compare the first-year cash and the full picture side by side.",
      },
      {
        q: "Can I share my placement notes with friends?",
        a: "Yes. Turn on Share to web for a page in Reblet Notes to get a public link. Anyone with the link can read the page and the pages inside it, without an account, so sharing your Placements page shares the whole prep folder.",
      },
      {
        q: "Does Reblet list jobs in India?",
        a: "Reblet's job board lists roles from company career pages in every country plus remote roles. Some remote roles are open to candidates in India, so check the location rules on each posting. The notes, feed and profile tools work for everyone, wherever you are.",
      },
    ],
    content: `Placement season doesn't usually go wrong because students don't work hard. It goes wrong because everything is scattered. The DSA sheet is in one app, core subject notes in another, the list of off-campus applications in your email, interview experiences in a WhatsApp group, and when two offers finally arrive, the comparison happens in your head at 1 am.

This guide gives you one system for the whole season, from the first DSA problem to choosing between offers. It's built with free notes templates in [Reblet Notes](/notes), but the structure works anywhere. It's written for engineering students and freshers in India preparing for campus drives and off-campus hiring, and the same approach works for internships and new grad roles abroad.

## The whole system on one page

Create one page called **Placements**, and put six pages inside it:

| Page | What it holds | Built from |
| --- | --- | --- |
| Master plan | Your goal, timeline and this week's priorities | Weekly plan template |
| DSA plan | A 12-week topic plan and a problems tracker | LeetCode tracker template |
| Core subjects and aptitude | OS, DBMS, CN, OOPs, SQL and aptitude notes | Blank pages with toggles |
| Application tracker | Every company you apply to, with status and next step | Job applications template |
| Interview notes | One page per company: research, stories and a debrief after every round | Interview prep template |
| Offer comparison | A side-by-side table of every offer | Blank page with a table |

Every page lives inside Placements, so one click on that page in the sidebar shows everything. Add Placements to favorites and it stays at the top.

If you're new to Reblet Notes, our guide to using it as a [free Notion alternative for students](/blog/free-notion-alternative-for-students) covers the basics: pages, blocks, AI and sharing.

## Step 0: Know your timeline

Placement timelines vary by college, but the shape is usually similar:

- **Second year and early third year:** build fundamentals. One programming language, basic DSA, and one or two real projects.
- **Third year:** internship drives at many colleges, plus off-campus internship applications. A good internship often leads to a pre-placement offer (PPO).
- **Summer before final year:** the most important prep window. DSA, core subjects, resume, and mock interviews.
- **Seventh semester:** most full-time campus drives. Service companies often hire in bulk through aptitude and coding tests, while product companies use online assessments followed by technical and HR rounds.
- **Final year, all year round:** off-campus hiring through careers pages, referrals and job boards. It doesn't stop when campus season ends.

Write your own version at the top of the Master plan page as a callout: "Goal: SDE role at a product company. First drive: August. Today: 12 weeks to go." Seeing the countdown every time you open your notes is surprisingly motivating.

## Template 1: The placement prep master plan

The master plan is the page you open every morning. It should answer one question: what am I doing this week?

Build it like this:

1. A callout at the top with your goal, target companies and the date of the first drive.
2. A small table of phases: weeks 1 to 4 for DSA basics, 5 to 8 for advanced DSA and core subjects, 9 to 12 for mock interviews and revision.
3. A "This week" to-do list with three to five priorities, not twenty.
4. A "Wins" section at the bottom. Write one line every time something good happens: a problem solved without hints, an OA cleared, a referral received.

The built-in Weekly plan template already has goals, a to-do list for each weekday and a wins section. Create the page from it and duplicate it every Sunday from the page menu. Your old weeks become a log of how far you've come.

## Template 2: A 12-week DSA plan

DSA is the part of placement prep that takes the most time, so it needs the most structure. Here's a 12-week plan that works for most students with two to three hours a day:

| Week | Topics | Target |
| --- | --- | --- |
| 1 | Arrays, strings, time and space complexity | 15 problems |
| 2 | Hashing, prefix sums, two pointers | 15 problems |
| 3 | Sliding window, sorting, binary search | 15 problems |
| 4 | Recursion, backtracking | 12 problems |
| 5 | Linked lists, stacks, queues, monotonic stack | 15 problems |
| 6 | Trees: traversals, BST, lowest common ancestor | 15 problems |
| 7 | Heaps, greedy, intervals | 15 problems |
| 8 | Graphs: BFS, DFS, topological sort, union find | 15 problems |
| 9 | Shortest paths, minimum spanning tree | 10 problems |
| 10 | Dynamic programming: 1D and 2D | 15 problems |
| 11 | Dynamic programming: subsequences, knapsack, DP on trees | 12 problems |
| 12 | Tries, bit manipulation, mixed revision and timed mocks | 15 problems |

That's around 170 problems, which is plenty if you understand each one. If you have more time, stretch the plan; if you have less, cut weeks 9, 11 and 12 down to the most common patterns.

### How to set up the DSA page

Create the DSA plan page from the built-in LeetCode tracker template. It gives you a problems table with Problem, Difficulty, Pattern, Solved and Notes columns, a checklist of patterns to review and a code block to start from. Paste the 12-week table above it, and add a few things:

- **One sub-page per pattern** (Sliding window, Binary search, Graphs, DP). Each holds the template code for that pattern, two or three classic problems, and the mistakes you made.
- **Code blocks in your interview language.** Type /code and pick C++, Java, Python or any of the 19 supported languages. Highlighting and indentation are kept, unlike in a normal document.
- **Toggles for hints.** For each problem you needed help with, add a toggle: the question on the line, the key idea hidden inside. When you revise, try to recall the idea before opening it.
- **Drawings for tricky ideas.** Type /drawing to sketch a recursion tree, a DP table or a graph traversal by hand. A picture of how the pointers move is easier to remember than a paragraph.

### Rules that make the plan work

- **Pattern first, problem second.** Write down the pattern in the table every time. In an interview, recognising the pattern is half the solution.
- **Revisit after 1, 3 and 7 days.** Add a "Revisit" checklist on the DSA page and tick problems off as you redo them from scratch.
- **Time yourself from week 6.** Real online assessments are timed, often 60 to 90 minutes for two or three problems.
- **Use AI to understand, not to solve.** Select a confusing editorial paragraph and choose Explain this, or summarise your own pattern notes into a revision sheet with Summarize this page. Don't ask it for the answer before you've tried.

## Core subjects and aptitude

Many interviews include questions on operating systems, DBMS, computer networks and object-oriented programming, plus SQL queries. Service company drives also test aptitude and verbal reasoning.

Make one page per subject inside "Core subjects and aptitude", and use toggles as flashcards:

- **OS:** "What is a deadlock and what are its four conditions?" with the answer inside the toggle.
- **DBMS:** "Explain normalisation up to 3NF with an example." Add an ER diagram as a drawing.
- **Computer Networks:** "What happens when you type a URL in the browser?" Draw the steps.
- **OOPs:** "Difference between abstraction and encapsulation, with a real example."
- **SQL:** Keep your queries in SQL code blocks: second-highest salary, joins, group by with having.

For aptitude, a simple table works: topic, formulas, accuracy on your last practice test. Revisit the weakest topic first each week.

Before an interview, open the subject page and use the "On this page" outline on the right (on a wide screen) to jump between topics quickly.

## Template 3: The off-campus application tracker

Campus drives come to you. Off-campus jobs don't, so you need a tracker. Without one, you'll apply to the same role twice, miss an online assessment link that went to spam, and forget who referred you.

Start from the built-in Job applications template, then expand the table to these columns:

| Company | Role | Source | Applied | Status | OA or interview date | Next step | Contact |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Example Labs | SDE 1 | Referral | 3 Dec | OA received | 9 Dec | Practise graphs | Senior from college |
| Example Corp | Graduate Engineer Trainee | Careers page | 1 Dec | Applied | | Follow up 15 Dec | |
| Example Systems | Backend Engineer (Remote) | Reblet | 28 Nov | Interview | 11 Dec | Revise DBMS | Recruiter |

Add a callout above the table that defines your statuses, so you always use the same words: Wishlist, Applied, OA, Interview, Offer, Rejected, No response. You can colour or highlight the status text (there are nine colours), for example green for offers and red for rejections, so the table reads at a glance.

### Where to find roles

- Company careers pages, checked weekly for the companies on your wishlist.
- Referrals from seniors and alumni. Draft the message in your notes first, then select it and use Make it professional to tidy it up.
- LinkedIn job posts and recruiters. Our guide on [using LinkedIn for software jobs](/blog/how-to-use-linkedin-for-swe-jobs) covers what works.
- [Reblet's job board](/jobs), which lists roles from company career pages in every country plus remote roles, including [internships](/jobs/internships) and [new grad roles](/jobs/new-grad). Check each remote posting's location rules before applying.
- The [Reblet feed](/feed), where students share openings, referrals and interview experiences.

### The Sunday review

Below the table, keep a "Follow-ups this week" checklist (the template already has one). Every Sunday:

1. Update every row whose status changed.
2. Follow up on applications older than two weeks with no response.
3. Add five to ten new roles to Wishlist.
4. Check for upcoming OA and interview dates and put prep tasks in the master plan.

Before you send out applications, [rate your profile](/rank) to get an AI score and specific suggestions for your GitHub, LinkedIn and portfolio. Recruiters look at these, especially for off-campus roles.

## Interview notes: one page per company

When a company moves you to interviews, create a page inside "Interview notes" from the built-in Interview prep template. It has:

- **About the company:** what they build, why you want to work there, recent news.
- **My stories:** toggles for a project you're proud of, a time you disagreed with a teammate and a bug that took a while to find, each written as situation, task, action, result.
- **Questions to ask them:** a few thoughtful questions for the end of the interview.
- **Day before:** a checklist to re-read the job post, test your camera and mic, and prepare a quiet room.

### Write a debrief after every round

Within an hour of each round, add a section: "Round 2: Technical". Write the questions you were asked, what you answered, what you'd say differently and anything the interviewer hinted at. Then select it and choose Find action items to turn it into a to-do list for the next round.

These debriefs are gold. After a few companies you'll see the same questions repeating. Sharing a cleaned-up version on the [Reblet feed](/feed) helps the next batch of students, and our post on [technical interview mistakes to avoid](/blog/technical-interview-mistakes-to-avoid) covers what to watch for in the room.

## System design notes, drawn by hand

Some product companies ask freshers basic low-level design (design a parking lot, a library system) and, for experienced roles, high-level system design. Even if you're not asked, a quick diagram helps in project discussions.

Make a "Design" page and turn it into a drawing from the page menu, or add drawings inside a normal page with /drawing. Sketch the components (clients, load balancer, app servers, cache, database, queue) and write the trade-offs next to them in text. Hand-drawn diagrams are faster to make and easier to remember than polished ones.

## Template 4: The offer comparison sheet

If you're lucky enough to get two offers, or deciding between a PPO and an off-campus offer, don't compare the CTC numbers. CTC in India often includes things that never show up as monthly cash.

Create an "Offer comparison" page and build this table, with one column per offer. The numbers below are illustrative, not real offers:

| Factor | Offer A | Offer B |
| --- | --- | --- |
| Total CTC (per year) | 12 LPA | 10 LPA |
| Fixed pay | 9 LPA | 9.2 LPA |
| Variable or performance bonus | 1.5 LPA | 0.8 LPA |
| Joining bonus (one time) | 1.5 LPA | None |
| Stocks or ESOPs | None | Small grant over 4 years |
| Estimated monthly in-hand | Fill in | Fill in |
| Location and cost of living | Bengaluru | Pune |
| Bond or service agreement | 2 years | None |
| Joining date | July | June |
| Role and tech stack | Support-heavy, legacy stack | Backend, modern stack |
| Team, mentorship and learning | Unclear | Strong, met the team |
| Work from home policy | Office 5 days | Hybrid |

On paper, Offer A is 2 LPA higher. In practice, 1.5 LPA of it is a one-time joining bonus, the variable part depends on performance, there's a two-year bond, and the role is weaker for learning. Offer B pays almost the same fixed salary with a better role and no bond. Laid out like this, the decision is a lot clearer.

### What to put in each row

- **Fixed pay:** the part you're paid monthly. This is what your in-hand salary is based on.
- **Variable pay:** ask how much was actually paid out last year, not the maximum.
- **Joining bonus:** usually one time, and sometimes has to be paid back if you leave early. Read the clause.
- **Stocks or ESOPs:** note the vesting schedule. Startup ESOPs may be worth a lot or nothing.
- **In-hand salary:** fixed pay minus provident fund, professional tax and income tax. Use a salary calculator for your tax regime, and write the result in the table.
- **Bond:** the length and the amount you'd owe if you leave early.
- **The role itself:** what you'll actually build in your first year matters more for your second job than a small difference in salary.

Under the table, add a "Questions to ask HR" checklist and a short "My decision" paragraph. Writing down why you chose one offer stops you second-guessing it later.

## Share your prep with friends (and get theirs)

Placement prep is easier in a group. Open Share on your Placements page and turn on Share to web. Anyone with the link can read the page and every page inside it, without signing up, so one link shares your whole DSA plan, core notes and debriefs. Turn it off when the season is over.

You can also send a page directly to people who follow you back on Reblet. A good arrangement for a study group: each person owns two or three core subject pages and shares them with the rest.

We also share free templates on LinkedIn, including a placement prep plan, an off-campus application tracker, an offer comparison sheet and a DSA plan, plus hand-drawn system design pages. Open any of them, then recreate the layout in your own notes with the steps above. It takes about ten minutes, and rebuilding it yourself helps you adapt it to your own college and timeline.

## Common mistakes in placement prep

- **Too many resources.** Pick one DSA sheet and one source per core subject. Switching every week feels productive and isn't.
- **Solving without tracking.** If you don't write down the pattern and what you got wrong, you'll make the same mistake in the OA.
- **Ignoring core subjects until the night before.** Ten minutes of toggles a day beats a panicked all-nighter.
- **Applying off-campus without a tracker.** You will lose an OA link. Everyone does.
- **Skipping the debrief.** The questions you were asked last week are the best predictor of what you'll be asked next week.
- **Choosing an offer by CTC alone.** Break it down first.

## Your first hour

1. Open [Reblet Notes](/notes) and create a page called Placements.
2. Inside it, create Master plan from the Weekly plan template and write your goal and first drive date in a callout.
3. Create DSA plan from the LeetCode tracker template and paste in the 12-week table.
4. Create Application tracker from the Job applications template and add your first five wishlist companies.
5. Create empty pages for Core subjects and aptitude, Interview notes and Offer comparison.
6. Add Placements to favorites.
7. Solve today's first problem and log it in the tracker.

Then [rate your profile](/rank), [browse reviewed jobs](/jobs) to fill your wishlist, and [join the conversation on the Reblet feed](/feed). Placement season is long. A system you trust makes it a lot less stressful.`,
  },
  {
    slug: "when-to-apply-summer-2027-internships-timeline",
    title: "When to Apply for Summer 2027 Internships: A Month-by-Month Timeline",
    seoTitle: "When Do Summer 2027 Internships Open? Month-by-Month Timeline",
    description:
      "When summer 2027 internships open: big tech, quant firms, startups and Canadian co-op, month by month, plus what to do if you're applying late.",
    date: "2026-11-08",
    updated: "2026-12-09",
    keywords: [
      "when do summer 2027 internships open",
      "when to apply for summer 2027 internships",
      "best time to apply for summer internships",
      "summer 2027 software engineering internships",
      "internship application timeline",
    ],
    faqs: [
      {
        q: "When do summer 2027 internships open?",
        a: "Most big tech and well-known startup internships for summer 2027 open between July and October 2026. Quant and trading firms open earliest, often from June. Mid-size companies follow from October to January, and smaller startups keep hiring into spring 2027.",
      },
      {
        q: "Is it too late to apply for a summer 2027 internship in December or January?",
        a: "No. Many roles are still open, especially at mid-size companies and startups, and some large companies keep posting into the new year. Apply to the newest postings first, ask for referrals, and keep applying until you've signed an offer. [Browse open internships on Reblet](/jobs/internships).",
      },
      {
        q: "When is the best time to apply for summer internships?",
        a: "As soon as a role opens. Most internships are reviewed on a rolling basis, so applying in the first week or two gives you the best chance at an interview slot. For big tech that usually means August to October of the year before.",
      },
      {
        q: "When do Canadian co-op applications open?",
        a: "About one term ahead: September to November for winter (January to April) terms, January to March for summer terms, and May to July for fall terms.",
      },
    ],
    readTime: "6 min read",
    content: `The most common mistake in internship recruiting isn't a weak resume. It's applying after most of the seats are gone.

Software internships for next summer open a lot earlier than most students expect, and the timing is different for big tech, quant firms, startups, and Canadian co-op. Here's how the year usually runs, so you can plan around it instead of reacting to it.

## The short version

- **Big tech and well-known startups:** applications open between July and October, the year before the internship.
- **Quant and trading firms:** earliest of all, often June to September.
- **Mid-size companies:** October to January.
- **Smaller startups:** January to April, sometimes later.
- **Canadian co-op:** roughly four months before each work term starts.
- **New grad roles:** August to November of your final year.

Most roles are reviewed on a rolling basis. A posting that's open in December may already have filled most of its spots in October.

## Month by month

### June to August

Quant firms like Jane Street, Hudson River Trading, IMC and Jump Trading open their internship programs first. If you're interested in quantitative trading or research, this is when to apply.

This is also the time to get your resume ready. Pick your two best projects, write each bullet as an achievement with a number, and ask someone who has interned before to read it.

### September and October

This is the busiest stretch. Large tech companies and well-funded startups open most of their summer internships, and early applicants get the first interview slots.

Apply widely. Twenty to forty applications in this window is normal. Keep a simple spreadsheet with the company, role, date applied and status so you can follow up and don't apply twice.

Online assessments usually arrive within a few weeks of applying. Set aside time for them; they often have a deadline of five to seven days.

### November and December

Interviews peak. Many students get their first offers now, often with a deadline of two to four weeks.

If you haven't applied yet, it isn't too late. Plenty of roles are still open, especially at mid-size companies. Check [internships on Reblet](/jobs/internships) and apply to the ones posted most recently first.

### January to March

Mid-size companies and many startups are still hiring. This is also when a lot of smaller companies decide they have budget for interns.

If you have an offer with a deadline but are waiting on a company you prefer, it's fine to tell that company you have a deadline and ask whether they can speed things up.

### April and May

Late openings come from startups, research labs, and companies that had a candidate back out. Fewer roles, but much less competition. Keep applying until you've signed something.

## Canadian co-op terms

Co-op runs on four-month work terms, and hiring happens about one term ahead:

| Work term | Typical application window |
| --- | --- |
| Winter (January to April) | September to November |
| Summer (May to August) | January to March |
| Fall (September to December) | May to July |

Your school's co-op portal handles a lot of this, but many companies also post co-op roles publicly. Applying to both is fine and often doubles your options. Students on a co-op stream can also apply to most "intern" roles, since they're usually the same job with a different name.

## New grad roles

Full-time new grad roles follow the same pattern a year later. Most open between August and November of your final year, and many companies give return offers to their own interns first. If you're interning the summer before you graduate, doing well there is the single best new grad strategy.

You can browse current openings on the [new grad job board](/jobs/new-grad).

## What to do this week

1. **Update your resume.** One page, achievements with numbers, projects linked.
2. **Make a list of 30 companies** you'd be happy to work at, mixing big names and smaller ones.
3. **Apply to five of them this week,** starting with roles posted in the last few days.
4. **[Set up a job alert](/alerts)** so new roles reach you the day they're posted, before the rolling review fills them up.

Timing won't get you an offer by itself, but applying early makes sure your application is actually read. Start now and you'll be ahead of most of the people you're competing with.`,
  },
  {
    slug: "introducing-featured-student-profiles",
    title: "Introducing Featured Student Profiles on Reblet",
    description:
      "For $3, put your profile at the top of Reblet's job board for 30 days. Here's what you get, where it shows up, and how to make yours stand out.",
    date: "2026-11-06",
    readTime: "4 min read",
    content: `Job boards are built for one direction: students search, companies get flooded with applications. Recruiters looking for strong students have to dig through the same noisy channels everyone else uses.

Featured student profiles flip that. Instead of only applying to jobs on Reblet, you can put yourself where recruiters and hiring managers already look: the top of the job board.

## What you get

For **$3**, your profile is featured on Reblet for **30 days**. Your card includes:

- **A professional photo** - you upload it and crop it right in the browser, so your face is centered every time.
- **Your name, school, and graduation year** - the basics a recruiter checks first.
- **A one-line headline** - what you're about and what you're looking for.
- **Up to three highlights** - your best achievements, each tagged as experience, award, project, leadership, research, or academic.
- **Your links** - LinkedIn, GitHub, resume, portfolio, and extra links, one tap away.

## Where it shows up

Featured profiles appear in two places:

1. **The Featured students row** at the top of [the job board](/jobs), the first thing people see when they open Reblet.
2. **The featured student spotlight** - visitors periodically see one featured profile up close, rotating through everyone who's featured so each student gets a fair turn.

Anyone can click a card to see the full profile and open your links.

## Why highlights, not skill lists

Most profiles list the same tools: Python, Java, React, SQL. That doesn't help a recruiter tell students apart. So the featured card is built around what you've done, not what you've listed.

A highlight like "Built a course planner used by 12,000 students" or "1st place out of 150 teams at a campus hackathon" says more in one line than a row of logos. We wrote a whole post on this: [Stand Out to Recruiters: Lead With Achievements, Not Skill Lists](/blog/stand-out-to-recruiters-achievements-not-skills).

## How to get featured

1. **Sign in** to your Reblet account.
2. **Go to [the Featured page](/featured)** and continue to payment.
3. **Build your profile.** Upload and crop your photo, then fill in your details and highlights. A live preview shows your card exactly as recruiters will see it, and it updates as you type.
4. **Save, and you're live.** Your card shows up on the job board within minutes.

You can edit your profile any time during your 30 days. Find it under **Your featured profile** on your [profile page](/profile).

## Tips for a strong card

- **Use a clear, well-lit headshot.** Face the camera, plain background, no group photos.
- **Make every highlight specific.** Start with an action and include a number: users, rank, percent, members.
- **Keep the headline short.** Say what you are and what you want: "CS junior building ML tools, seeking Summer 2027 internships."
- **Add your links.** A recruiter who likes your card will click through to your GitHub or resume, so make sure they're up to date.

## Ready?

[Get featured on Reblet](/featured) and put your best work in front of the people hiring.`,
  },
  {
    slug: "stand-out-to-recruiters-achievements-not-skills",
    title: "Stand Out to Recruiters: Lead With Achievements, Not Skill Lists",
    description:
      "Every student lists Python and React. Here's how to show recruiters what you've actually done, in the few seconds they give you.",
    date: "2026-11-06",
    readTime: "6 min read",
    content: `Open ten student resumes and you'll see the same line ten times: "Skills: Python, Java, React, SQL, Git, AWS." It's not wrong. It's just invisible. When every candidate lists the same tools, the list stops telling a recruiter anything.

What does tell them something is what you did with those tools. That's the shift this post is about.

## Why skill lists don't work

Recruiters skim. A first pass on a profile takes seconds, not minutes. In that window they're asking one question: has this person done something real?

A skill list can't answer that. "React" could mean you shipped a product used by thousands of people, or that you finished half a tutorial. Recruiters know this, so they mostly skip the list and look for evidence.

Skills still matter. They help you show up in keyword searches and get past applicant tracking systems. But they're the filter, not the pitch. Once a human is looking, achievements do the work.

## What counts as an achievement

You probably have more than you think. An achievement is anything with a result attached. Six kinds show up again and again on strong student profiles:

- **Experience** - an internship, a research assistant role, a part-time dev job. "SWE intern at a fintech startup, built the dashboard customers use to track payments."
- **Awards** - hackathons, coding competitions, scholarships. "1st place out of 150 teams at a campus hackathon."
- **Projects** - something you built that other people use. "Course planner used by 12,000 students at my university."
- **Leadership** - running a club, organizing an event, mentoring. "President of Women in CS, grew membership from 120 to 400."
- **Research** - lab work, papers, posters. "Co-authored a paper on efficient NLP models, accepted at a 2026 workshop."
- **Academics** - when they're genuinely strong. "Dean's List every semester, 3.9 GPA."

You don't need one of each. Two or three strong ones beat ten weak ones.

## How to write one that lands

The difference between a forgettable line and a memorable one is usually specifics. Compare:

- "Worked on backend services" vs. "Cut API latency by 40% by adding a caching layer"
- "Built a mobile app" vs. "Shipped an iOS app with 50,000+ downloads"
- "Member of the AI club" vs. "Founded the campus AI club, now 250 members"

The second version of each one does three things:

1. **Starts with an action** - built, shipped, cut, founded, led. Not "worked on" or "helped with."
2. **Has a number** - users, percent, rank, members, dollars saved. Numbers are the fastest thing for a skimming eye to catch.
3. **Fits on one line** - if it needs a paragraph to explain, it's not a highlight yet. Trim it until it reads in one breath.

If you don't have a number, use scale or context instead: "used by my whole department," "adopted by the club as its official tool," "selected as one of 10 finalists."

## Don't have big achievements yet?

That's normal, and it's fixable faster than you'd think.

- **Ship something small, then get people to use it.** A tool your classmates actually use is a better story than a complex project nobody touched. Even 50 users is a real number.
- **Enter one hackathon.** You don't need to win. "Built a working prototype in 24 hours with a team of four" is already more interesting than a skill list.
- **Take on one thing in a club.** Organize a workshop, run the Discord, ship the club website. Leadership doesn't require a title.
- **Measure what you already did.** Go back to old projects and find the numbers. How many users? How much faster? How many stars or forks?

## Put achievements where recruiters look

Once you have two or three strong lines, put them everywhere a recruiter might land:

- **Top of your resume** - a short highlights section above your experience works well for students with thin work history.
- **Your LinkedIn headline and About section** - lead with your best result, not your major.
- **Your portfolio homepage** - the first screen should show what you built and who used it, not a list of logos.

Reblet's [featured student profiles](/featured) are built around this idea. Instead of a wall of programming languages, your card leads with up to three highlights, each tagged as experience, award, project, leadership, research, or academic, right next to your photo, school, and links. Recruiters browsing [the job board](/jobs) see what you've done at a glance.

## The bottom line

Your skills get you into the search results. Your achievements get you the interview. Pick your best two or three, make each one specific with a number, and put them where recruiters look first.`,
  },
  {
    slug: "best-swe-internships-summer-2027",
    title: "Best Software Engineering Internships for Summer 2027",
    description:
      "Which internships pay the most, when apps open, and what actually gets you the offer.",
    date: "2026-11-01",
    readTime: "5 min read",
    content: `Every year around August, the SWE internship rush begins. If you're a sophomore or junior trying to lock down a Summer 2027 spot, the window is already open - and some of the best-paying ones close fast.

## Who's paying the most?

Intern pay varies wildly. Some companies pay $25/hr, others pay more than most people's first full-time salary. These are the ones that consistently pay the highest:

- **Jane Street** - $60/hr+ in NYC. Probably the single highest-paying internship you can get. Extremely competitive.
- **Google** - $55/hr+ in Mountain View. They also throw in a housing stipend, which matters when Bay Area rent is $3K/month.
- **Stripe** - $55/hr+ in SF. Smaller intern class, so you actually get real mentorship instead of being one of 3,000 interns.
- **Meta** - $52/hr+ in Menlo Park. Relocation package included.
- **Amazon** - $50/hr+ across a bunch of locations. Probably the easiest of these to get into - they hire a lot of interns.

## Application timelines

This catches people off guard every year. Quant firms and trading shops open apps in **August**. By the time you hear about it in November, half the spots are already gone.

- **Aug–Sep**: Jane Street, Two Sigma, Citadel (these fill up quick)
- **Sep–Nov**: Google, Meta, Amazon, Microsoft
- **Oct–Feb**: Startups and mid-size companies - still great roles, just less name recognition

## Actually getting the offer

Forget trying to optimize your LinkedIn profile. The stuff that actually moves the needle:

1. **Have a real project** - Not a to-do app from a tutorial. Deploy something. Even if it's small, having a live URL you can point to separates you from 90% of applicants.
2. **Grind LeetCode** - Nobody loves it, but mediums are the standard. You need to be comfortable solving them in 25 minutes.
3. **Don't only apply to FAANG** - Stripe, Databricks, Ramp, and a bunch of other companies have great intern programs. Less competition too.
4. **Get referrals where you can** - A referral won't get you the job, but it will get your resume looked at instead of filtered out by some ATS.

## Where to look

We post internship openings on Reblet as we find them - check [the internships page](/jobs/internships) if you want to skip the noise of LinkedIn and Handshake.`,
  },
  {
    slug: "new-grad-software-engineer-salary-guide-2027",
    title: "New Grad Software Engineer Salary Guide 2027: Base, Stock, Bonus and Total Comp",
    seoTitle: "Software Engineer Salary 2027: New Grad Pay and TC",
    description:
      "What new grad software engineers make in 2027: base, stock, bonus and total comp at big tech, quant firms and startups, plus intern pay and negotiation.",
    date: "2026-10-28",
    updated: "2026-12-09",
    readTime: "12 min read",
    keywords: [
      "software engineer salary 2027",
      "new grad software engineer salary",
      "new grad TC",
      "entry level software engineer salary",
      "software engineering intern salary",
      "tech salaries 2027",
      "what is a fair salary for a software engineer",
    ],
    faqs: [
      {
        q: "What is a typical new grad software engineer salary in 2027?",
        a: "It depends heavily on the type of company and the city. At large US tech companies, new grad total compensation (base plus stock plus bonus) is commonly reported in the range of about $140K to $190K a year. Mid-size companies and non-tech employers often pay less, quant and trading firms often pay much more, and startups vary widely. Check recent reports for your specific company and location before negotiating.",
      },
      {
        q: "What does TC mean?",
        a: "TC means total compensation: your base salary plus the yearly value of your stock grant plus any annual bonus. Some people also include the signing bonus spread over the first year. Always compare offers on the same basis, ideally year-one cash and four-year total separately.",
      },
      {
        q: "How much do software engineering interns make?",
        a: "In the US, software engineering interns at tech companies are typically paid by the hour or month, and listings on Reblet commonly show ranges like $40 to $70 an hour, with some companies paying more. Many also offer housing or a relocation stipend. Canadian co-op pay is usually lower; for example, some co-op listings show around CA$22 to CA$35 an hour.",
      },
      {
        q: "Should new grads negotiate their offer?",
        a: "Yes, politely. Base salary bands for new grads are often fixed, but stock grants, signing bonuses and start dates often have room. The most effective lever is a competing offer. Without one, you can still ask whether there's any flexibility, which rarely hurts.",
      },
      {
        q: "Is a startup offer with equity worth less than big tech?",
        a: "Often in guaranteed cash, yes. Startup equity can be worth a lot or nothing, it usually can't be sold until the company is acquired or goes public, and options cost money to exercise. Value a startup offer mostly on its cash, and treat the equity as a possible bonus rather than a sure thing.",
      },
      {
        q: "Do remote software engineer jobs pay less?",
        a: "Many companies adjust pay by location, so a remote role based in a lower-cost area may pay less than the same role in San Francisco or New York. Some companies pay one national rate. Check the posted salary range, which many US states now require in job listings.",
      },
    ],
    content: `Everyone asks "what's the TC?" and nobody gives a straight answer. This guide breaks down what new grad software engineers are being offered in 2027: base salary, stock, bonus and total compensation at different kinds of companies, what interns are paid, how city and remote work change the numbers, and how to negotiate without risking the offer.

Numbers below are typical figures reported publicly by engineers (for example on Levels.fyi) and in job postings. Your offer will depend on team, location and negotiation, so use these as a starting point, not a promise.

## The short version

- **Big US tech companies:** new grad total comp is commonly around $140K to $190K a year.
- **Quant and trading firms:** often far higher, with large bonuses on top of a high base.
- **Well-funded startups:** base salaries are often a bit lower than big tech, plus equity that may or may not be worth something.
- **Mid-size and non-tech companies:** often $90K to $140K, sometimes with little or no stock.
- **Interns:** commonly $40 to $70 an hour at tech companies, sometimes more.
- **Location matters:** the San Francisco Bay Area, Seattle and New York pay the most, but also cost the most.

## What "total comp" actually means

A software engineering offer usually has four parts:

| Part | What it is | Watch out for |
| --- | --- | --- |
| Base salary | Your fixed yearly pay, paid every month or two weeks | Usually the least flexible part for new grads |
| Stock (RSUs) | Company shares granted over several years | Vesting schedule and share price changes |
| Annual bonus | A yearly bonus, often a target percentage of base | Usually depends on company and personal performance |
| Signing bonus | A one-time payment when you join | Often has to be paid back if you leave within a year |

**Total comp (TC)** usually means base plus one year of stock plus target bonus. When comparing offers, look at two numbers separately: what you'll actually be paid in year one, and the total over four years.

### Vesting schedules matter

Stock usually vests over four years. Some companies vest evenly (25% a year), while others are back-loaded, with less in the first year and more later. A back-loaded grant can make year-one pay noticeably lower than the headline TC, which is why some companies add a bigger signing bonus.

## New grad pay at big tech

These are typical reported annualised figures for new grad software engineers at well-known US companies. They move every year and vary by location and team:

| Company | Base salary | Stock per year | Bonus | Total comp |
| --- | --- | --- | --- | --- |
| Google (L3) | $125K | $40K | $15K | $180K |
| Meta (E3) | $120K | $50K | $15K | $185K |
| Amazon (SDE 1) | $128K | $20K | $25K | $173K |
| Microsoft (59) | $115K | $25K | $0 | $140K |
| Apple (ICT2) | $125K | $30K | $15K | $170K |
| Stripe | $130K | $40K | $10K | $180K |

A few notes: Amazon's stock vesting is back-loaded, so year-one pay is lower than shown. Stock values swing with share prices, so a "$50K a year" grant can be worth noticeably more or less by the time it vests.

## Pay by type of company

| Company type | Typical new grad pay | What to know |
| --- | --- | --- |
| Quant and trading firms | Often well above big tech | Very selective; large bonuses; intense interviews |
| Big tech | Around $140K to $190K TC | Predictable, liquid stock, strong brand on your resume |
| Late-stage startups | Base close to big tech, plus equity | Equity may become liquid at an IPO or acquisition |
| Early-stage startups | Lower base, more equity | Equity is high-risk; you'll learn fast and own more |
| Mid-size tech | Around $100K to $150K | Often better work-life balance, less stock |
| Non-tech companies (banks, retail, healthcare) | Around $80K to $130K | Stable, often strong benefits, smaller bonuses |

Many US states now require salary ranges in job postings, so check the listing itself. On [Reblet's new grad jobs page](/jobs/new-grad), many roles show the posted range, for example a new grad role at an AI coding company listed at $185,000.

## What interns are paid

Software engineering interns at tech companies are almost always paid, usually hourly or monthly. Typical ranges you'll see in listings on [Reblet's internship page](/jobs/internships):

- **Big tech and well-funded AI companies:** often $50 to $70+ an hour, or about $8,000 to $11,000 a month.
- **Mid-size companies and startups:** often $30 to $50 an hour.
- **Canadian co-op terms:** often around CA$22 to CA$35 an hour, higher at large tech companies.
- **PhD and research internships:** usually at the top of the range.

Many companies add a housing stipend or corporate housing for summer interns, which can be worth several thousand dollars. Ask about it if the offer doesn't mention it.

## How location changes the numbers

- **Highest pay:** San Francisco Bay Area, Seattle and New York City.
- **Next tier:** Los Angeles, Boston, Austin, San Diego and Washington DC.
- **Lower:** most other US cities, where pay is lower but rent can be half or less.
- **Remote:** many companies adjust remote pay to where you live; some pay one national rate.
- **Canada:** new grad salaries are usually meaningfully lower than US salaries, even after converting currency, with big tech in Toronto and Vancouver at the top.

Taxes matter too. Washington and Texas have no state income tax, while California has one of the highest. Compare take-home pay after tax and rent, not headline TC.

## What is a fair salary for a software engineer in 2027?

A fair offer is one in line with what similar companies pay for the same level in the same city. To check:

1. Look up the exact level (L3, E3, SDE 1) at that company on a compensation site.
2. Compare with two or three similar companies in the same city.
3. Check the salary range in the job posting, if it has one.
4. Ask people in the [Reblet community](/feed) who've received offers recently. People share offers under the Offer topic.

If your offer is within the usual range, it's fair. If it's well below, that's a reason to ask questions before you sign.

## How to negotiate a new grad offer

Most new grads accept the first number. You don't need to be aggressive, but you should ask.

1. **Thank them and ask for time.** "Thank you, I'm excited about this. Could I have until Friday to review the details?"
2. **Get everything in writing:** base, stock (and vesting schedule), bonus, signing bonus, relocation and start date.
3. **Use competing offers.** This is the strongest lever by far. "I have an offer from another company with total comp of about $X. I'd prefer to join you; is there any flexibility on the stock or signing bonus?"
4. **Ask about the flexible parts.** Base bands are often fixed for new grads. Stock grants, signing bonuses, relocation and start dates often aren't.
5. **Stay polite and honest.** Never invent an offer. Recruiters talk, and it's easy to check.

If you don't have a competing offer, you can still ask: "Is there any flexibility in the offer, for example on the signing bonus?" The worst answer is no.

## Comparing two offers side by side

When you're deciding, write both offers into one table: base, stock per year, vesting, bonus, signing bonus, location, rent, tax, team and what you'll learn. Our [placement prep templates guide](/blog/placement-preparation-plan-notes-templates) includes an offer comparison sheet you can build in [Reblet Notes](/notes) in a few minutes.

## Still looking?

Browse reviewed [new grad software engineer jobs](/jobs/new-grad), [internships](/jobs/internships) and [remote roles](/jobs/remote) on Reblet, many with posted salary ranges. If you're early in your search, read [when to apply for summer 2027 internships](/blog/when-to-apply-summer-2027-internships-timeline) and [how to land your first software engineering job](/blog/how-to-land-first-software-engineering-job).`,
  },
  {
    slug: "how-to-land-first-software-engineering-job",
    title: "How to Land Your First Software Engineering Job",
    description:
      "What actually works when you're trying to get your first SWE job - from someone who's been through it.",
    date: "2026-10-25",
    readTime: "7 min read",
    content: `The first job is the hardest one to get. After that, everything gets easier because you have experience on your resume. But getting from zero to one is rough, and a lot of the advice out there is either too vague or written by people who haven't applied to a job in 15 years.

## Your resume

Keep it one page. Seriously. Nobody is reading page two.

- **Projects go first, not coursework.** A class project counts if you actually built something - but "completed CS 101" tells a recruiter nothing. If you built a web app, deployed it, and people used it, that's what goes at the top.
- **Add numbers.** "Built a React app" is boring. "Built a React app that 500 people use daily" - now you have my attention. Even rough numbers are better than none.
- **Plain formatting.** Those fancy two-column resume templates with icons and progress bars? ATS software can't parse them. Use a simple single-column layout. Jake's Resume template on Overleaf is a safe bet.

## Interview prep

Most tech interviews look roughly the same:

1. **Recruiter call** - 30 min, mostly behavioral, checking if you're a real person
2. **Technical screen** - 45 min LeetCode-style problem, usually easy-to-medium difficulty
3. **Onsite (or virtual onsite)** - 3–5 rounds of coding, maybe one system design if it's a more senior role, and a behavioral round

### How to study

Don't just randomly grind LeetCode. That's a waste of time.

- **First month**: Learn the patterns. Sliding window, two pointers, BFS/DFS, basic DP. Neetcode.io has a good roadmap for this.
- **Second month**: Do 2–3 problems a day. Focus on mediums. If you can consistently solve a medium in 25 minutes, you're in good shape.
- **Third month**: Do mock interviews. Practice talking through your solution out loud - that's the part most people skip and it's the part that trips them up in the actual interview.

## The job search itself

The conversion rate from application to offer is somewhere around 2–5%. That means if you apply to 50 places, you might get 1–3 offers. That's normal. Don't take rejection personally - it's a volume game.

- **Apply early** - Most companies do rolling admissions for new grad roles. The spots fill up. Applying in January for a role that opened in September means you're competing for fewer seats.
- **Don't sleep on mid-size companies** - Everyone applies to Google and Meta. Not everyone applies to Datadog, Cloudflare, or Ramp. Less competition, and honestly some of these places have better engineering cultures than Big Tech.
- **LinkedIn job search is noisy** - You'll see the same 200-applicant postings everyone else sees. Smaller job boards that focus on SWE roles ([like this one](/jobs)) tend to have less noise.

## Don't burn out

It's easy to go hard for two weeks and then stop. Set a small daily target - like 3 applications and 1 LeetCode problem - and actually stick to it. Consistency beats intensity. Most people who are actively searching land something within a couple months.`,
  },
  {
    slug: "side-projects-that-actually-get-you-hired",
    title: "Side Projects That Actually Get You Hired",
    description:
      "Not all projects are created equal. Here's what hiring managers actually notice on your resume.",
    date: "2026-11-02",
    readTime: "6 min read",
    content: `You've probably heard that you need side projects on your resume. That's true. But there's a massive gap between "I followed a YouTube tutorial and made a weather app" and "I built something that a hiring manager actually wants to talk about in an interview."

Let's close that gap.

## Why most projects don't help you

Recruiters see thousands of resumes. Most of them have the same handful of projects: a to-do app, a calculator, a portfolio website, a CRUD app with React and Node. These technically count as projects, but they don't tell the recruiter anything about you that they couldn't assume about every other CS student.

The bar isn't "can you code?" It's "can you solve a real problem, make decisions about trade-offs, and ship something that works?"

## What actually stands out

**Projects that solve a real problem you had.** The best projects come from scratching your own itch. If you built a tool because you needed it — a Chrome extension that blocks distracting subreddits during study hours, a script that scrapes your university's course catalog and alerts you when a seat opens — that story writes itself in the interview. You can explain the why, not just the what.

**Projects with users.** Even five real users puts you ahead of 95% of applicants. Deploy it. Share it. Put a link on your resume. If someone other than you has used your thing, that shows you can ship software that other people can actually figure out, which is literally the job.

**Projects that use infra.** A React app running locally is one thing. A React app deployed on Vercel with a Postgres database, auth, and a CI pipeline? Now you're demonstrating that you understand how real software works. You don't need to overcomplicate it — just going from "runs on my laptop" to "runs on the internet with real data" is a meaningful step.

## Project ideas worth building

If you're stuck for ideas, here are a few categories that tend to produce good resume material:

### Developer tools
Build something that makes developers' lives easier. A VS Code extension, a CLI tool, a GitHub Action. These tend to be small enough to finish in a few weekends but interesting enough to talk about. Bonus: other developers might actually use them.

### Data projects
Scrape an interesting dataset, clean it, and build something on top of it. A dashboard that tracks housing prices in your city. A tool that analyzes your Spotify listening history. An API that serves data about something niche you care about. Data projects show you can handle the messy reality of real-world information.

### Full-stack apps with auth
Pick a problem and build the whole thing. A study group finder for your university. A split-the-bill app. A workout tracker that does something Strava doesn't. Use a database, add login, deploy it. These are the closest thing to the actual work you'd do at a job.

### Open source contributions
Contributing to an existing open source project shows you can read someone else's code, navigate a large codebase, and work within established patterns. You don't need to land a massive feature — fixing a bug or improving docs for a well-known project still counts and still impresses.

## How to present them

Your resume bullet should focus on impact and decisions, not technologies:

**Weak:** "Built a web app using React, Node.js, Express, and MongoDB"

**Strong:** "Built a course seat tracker that monitors 2,000+ classes and texts students when spots open — used by 300 students at UMD"

See the difference? The second one tells a story. It has a number, a real use case, and an implied technical challenge (monitoring, notifications, scale).

## The one-project rule

You don't need five projects. You need one good one. If you spend a semester going deep on a single project — iterating on it, getting users, fixing bugs, adding features — that's worth more than five half-finished tutorials.

In interviews, depth beats breadth. Being able to talk for ten minutes about the design decisions, trade-offs, and bugs in one project is way more impressive than having a shallow explanation of five.

## Where to share

Put the live URL on your resume. Put the GitHub link on your resume. If the project has a landing page, even better. Make it trivially easy for someone reviewing your resume to go from reading about your project to seeing it live.

Check out the [new grad jobs page](/jobs/new-grad) and [internships page](/jobs/internships) to find roles worth applying to once your resume is in shape.`,
  },
  {
    slug: "companies-still-hiring-swe-interns-november-2026",
    title: "Companies Still Hiring SWE Interns (November 2026)",
    description:
      "Missed the early recruiting window? These companies are still taking applications.",
    date: "2026-11-02",
    readTime: "4 min read",
    content: `If you're reading this in November and panicking because you don't have an internship lined up yet — relax. You're not as behind as Twitter makes you think.

Yeah, Jane Street and Citadel closed their apps in September. Google's been filling spots since October. But there are a ton of companies that are still actively hiring right now, and some of them won't even open apps until January.

## Who's still open?

This isn't an exhaustive list, but these are companies we've confirmed are still accepting applications as of early November 2026:

- **Amazon** — They hire so many interns that their pipeline stays open well into the winter. If you haven't applied yet, do it today. The bar isn't lower later, but there are still seats.
- **Microsoft** — Explore program for freshmen/sophomores and regular SWE internships both tend to stay open through December.
- **Capital One** — Their tech internship program recruits on a longer timeline than most finance companies. Usually open through November/December.
- **IBM** — Not the sexiest name, but they hire a lot of interns across a ton of locations and the process is straightforward.
- **Salesforce** — Futureforce internships usually stay open late. Good mentorship, decent pay, and the vibe is more chill than FAANG.

## Companies that hire on rolling timelines

Some companies don't do a single big recruiting push. They post roles as teams need them, which means new openings pop up all year:

- Most **defense contractors** (Northrop Grumman, Lockheed Martin, Raytheon) — These aren't glamorous but they pay well and the interviews are way easier than Big Tech. Clearance stuff can be a hassle though.
- **Banks and financial institutions** — JPMorgan, Goldman Sachs tech programs, and a bunch of regional banks hire interns on longer timelines.
- **Startups** — Series A and B companies often don't think about their intern program until Q1. Check Y Combinator's Work at a Startup page, or just browse company career pages directly.

## What if you're applying late?

A few things to keep in mind:

**Your application isn't weaker just because it's November.** Companies that are still hiring expect to receive applications now. You're not competing against the people who applied in August — those spots are already filled. You're competing against other November applicants.

**Smaller companies are your friend right now.** The 50-person startup that just raised a Series B probably hasn't even thought about interns yet. When they do post, there will be way fewer applicants than a Google or Meta posting.

**Tailor your resume for each application.** When there are fewer spots, every detail matters more. If the job description mentions Python and AWS, make sure those are visible on your resume — not buried in a skills section at the bottom.

**Follow up.** At smaller companies, sending a polite follow-up email to the recruiter or hiring manager a week after applying can genuinely make a difference. Don't do this at FAANG (nobody will read it), but at a 200-person company? It works.

## Keep checking

We add new internship postings to Reblet as we find them. The [internships page](/jobs/internships) filters down to just intern roles — worth checking every few days since new ones show up all the time.

The recruiting cycle isn't over just because r/csMajors says it is. Keep applying.`,
  },
  {
    slug: "remote-vs-in-office-new-grad",
    title: "Remote vs In-Office: What New Grads Should Actually Pick",
    description:
      "The remote vs office debate hits different when you have zero years of experience. Here's the honest trade-off.",
    date: "2026-10-20",
    readTime: "5 min read",
    content: `Every new grad job posting now has a little tag: Remote, Hybrid, or On-site. And you probably have a strong opinion about which one you want. But the honest answer for most new grads is more nuanced than "remote is always better."

## The case for going in

This isn't a boomer take. Here's the reality:

**You learn faster in person.** When you're stuck on something and the senior engineer is ten feet away, you can ask a quick question and get unstuck in two minutes. Over Slack, that same question might take an hour to get answered — or you burn two hours going down the wrong path because you didn't want to "bother" anyone.

**You build relationships that matter.** The people you work with early in your career become your professional network for the next decade. It's a lot easier to build those relationships over lunch than over Zoom calls with cameras off.

**You get more visibility.** Promotions and interesting projects tend to go to people that managers actually know. When you're remote, you have to be much more intentional about making your work visible. In the office, some of that happens naturally.

## The case for remote

**Money.** A remote job at a Bay Area company while living in Austin or Denver means you pocket a massive cost-of-living difference. Some companies adjust pay by location, but many don't — and even adjusted remote pay in a low-cost city often goes further than full pay in SF.

**Focus time.** Open offices are loud. If you do your best work in long uninterrupted blocks, remote is hard to beat. You can set up your own space exactly how you want it.

**No commute.** Getting two hours of your day back is real. That time compounds — over a year, you're getting back an entire month of waking hours.

## The honest recommendation

If this is your first job out of school, **lean toward in-person or hybrid for at least the first year.** The learning acceleration is real and it compounds. You'll ramp up faster, build stronger relationships, and have a much easier time figuring out how a real engineering org works.

After that first year, when you know what you're doing and have a network in place, go fully remote if you want. You'll have the context to be effective independently.

## The exception

If the remote job is at a meaningfully better company — better engineering culture, better comp, more interesting problems — take the remote job. Company quality matters more than location policy. A great remote job beats a mediocre in-office one every time.

Browse [remote SWE roles](/jobs/remote) or [all jobs](/jobs) on Reblet to see what's out there.`,
  },
  {
    slug: "technical-interview-mistakes-to-avoid",
    title: "Technical Interview Mistakes Everyone Makes",
    description:
      "The mistakes that cost you offers aren't the ones you think. Most of them happen before you write a single line of code.",
    date: "2026-10-15",
    readTime: "6 min read",
    content: `You studied LeetCode for months. You can solve mediums. You feel ready. Then you bomb an interview and have no idea what went wrong. Sound familiar?

Most interview failures aren't about not knowing the algorithm. They're about everything around the code — how you communicate, how you handle being stuck, and how you manage your time. Here are the mistakes that actually cost people offers.

## Jumping straight into code

This is the number one mistake. You hear the problem and immediately start typing. The interviewer wanted you to:

1. Ask clarifying questions
2. Talk through your approach
3. Confirm the approach makes sense
4. Then code

When you skip steps 1–3, you might solve the problem perfectly and still get a "no hire" because the interviewer couldn't tell if you understood what you were doing or got lucky.

**Fix:** Spend the first 3–5 minutes talking. Repeat the problem back. Ask about edge cases. Say "I'm thinking about using X approach because of Y" and wait for a nod before you start coding.

## Going silent

When you're stuck, your instinct is to go quiet and think. The interviewer interprets silence as "they have no idea what they're doing."

**Fix:** Think out loud. Say "I'm considering whether a hash map or sorting would be better here" or "I'm stuck on the edge case where the array is empty — let me think about that." The interviewer might even give you a hint if they can see where your thinking went wrong.

## Not managing time

A 45-minute interview is actually about 35 minutes of coding time (after intros and questions at the end). If you're still working on the brute force solution at minute 25, you're not going to have time for the optimal one.

**Fix:** If you can't see the optimal solution in 3 minutes, code the brute force fast and then optimize. A working brute force plus a verbal explanation of how you'd optimize beats an incomplete optimal solution every time.

## Ignoring edge cases

You solve the main case, say "done," and the interviewer asks "what if the input is empty?" and your code crashes.

**Fix:** Before you say you're done, test your code mentally with: empty input, single element, duplicates, negative numbers, and the largest possible input. Literally walk through your code with a simple example. This takes 60 seconds and catches most bugs.

## Over-engineering the solution

Sometimes the problem is simpler than you think. If the input size is small (n < 1000), a brute force O(n²) solution is fine. You don't need to invent a novel algorithm for everything.

**Fix:** Ask about input constraints. "What's the expected size of the input?" changes whether you need an O(n) solution or if O(n log n) is perfectly fine. Interviewers respect engineers who consider practical constraints.

## Being defensive about mistakes

The interviewer points out a bug. You get flustered and defensive. This is natural but it's a bad look.

**Fix:** Say "good catch, let me fix that." That's it. Interviewers expect bugs — they're looking at how you respond to feedback, not whether your first draft is perfect. Being coachable is literally on the rubric at most companies.

## Not preparing behavioral answers

You crushed the coding round and then stumble through "tell me about a time you disagreed with a teammate." Behavioral rounds matter more than people think, especially at companies like Amazon where they weight Leadership Principles heavily.

**Fix:** Prepare 4–5 stories from school, internships, or projects that cover: conflict, failure, leadership, a technical decision, and something you're proud of. Use the STAR format (Situation, Task, Action, Result) to keep them structured and under 2 minutes each.

## The meta-mistake

The biggest mistake is treating interviews as a test you either pass or fail. They're a conversation. The interviewer wants to hire you — their day is better when a candidate does well. Approach it like you're pair-programming with a colleague, not performing for a judge.

Ready to put this into practice? Check out the latest [SWE jobs](/jobs) and [internships](/jobs/internships) on Reblet.`,
  },
  {
    slug: "software-engineering-internship-no-experience",
    title: "How to Get a Software Engineering Internship With No Experience",
    description:
      "You don't need prior work experience to land a SWE internship. Here's exactly what to do if your resume feels empty.",
    date: "2026-11-03",
    readTime: "7 min read",
    content: `The biggest catch-22 in tech: you need experience to get an internship, but you need an internship to get experience. It feels impossible, but thousands of students land software engineering internships every year with zero prior work experience. Here's how they do it.

## First, redefine "experience"

When a job posting says "experience preferred," they don't exclusively mean paid work. They mean evidence that you can write code, solve problems, and work on something real. That evidence can come from anywhere:

- A personal project you built and deployed
- An open source contribution
- A class project where you went beyond the assignment
- A hackathon project
- A freelance project for a local business or campus organization

All of these count. A student who built and deployed a full-stack app used by 200 people at their university has more relevant experience than someone who spent a summer filing papers at a tech company.

## Build one real project

You don't need a portfolio of ten projects. You need one good one. Something you can talk about for ten minutes in an interview — what problem it solves, what technical decisions you made, what you'd do differently.

The key is that it needs to be **deployed and usable**. A GitHub repo with a README is okay. A live app with a URL that an interviewer can actually click on is way better. It shows you understand the full lifecycle of software — not just writing code, but shipping it.

**Good project ideas for someone with no experience:**

- A tool that solves a problem at your school (course scheduler, dining hall menu aggregator, study group finder)
- A Chrome extension that does something useful for a specific group of people
- A Discord or Slack bot for a community you're in
- A data dashboard that visualizes something interesting (your city's public transit data, sports stats, campus crime reports)

Pick something you actually care about. Passion projects are easier to build, easier to finish, and way easier to talk about in interviews.

## Target the right companies

Here's where most first-time applicants go wrong: they apply exclusively to FAANG and wonder why they never hear back.

Google gets over two million applications per year. Your odds there, with no experience, are extremely slim. But there are thousands of companies hiring SWE interns that get a fraction of those applications.

**Where to look:**

- **Defense and government contractors** (Northrop Grumman, Lockheed Martin, Booz Allen) — They hire tons of interns, the interview process is more straightforward, and the pay is solid. You might need US citizenship for some roles.
- **Banks and financial institutions** (Capital One, JPMorgan, Fidelity) — Tech intern programs at banks are often overlooked by CS students but they're well-structured with real mentorship.
- **Mid-size tech companies** (Datadog, Cloudflare, Ramp, Toast) — Less name recognition than FAANG but excellent engineering cultures and less competitive hiring.
- **Local companies and startups** — Check your city's tech scene. A 50-person startup might not post on LinkedIn but they'd love a motivated intern. Email them directly.

## Make your resume work with no experience

Your resume doesn't need to be long. It needs to be specific.

**Education section:** Put your GPA if it's above 3.0. List relevant coursework — Data Structures, Algorithms, Databases, Operating Systems. If you're in any CS-related clubs or honor societies, add them.

**Projects section:** This is the star of your resume. Two or three projects with impact-focused descriptions:

- Weak: "Built a web app using React and Node.js"
- Strong: "Built a course seat tracker that monitors 2,000+ classes and sends SMS alerts when spots open — used by 300 students at UMD"

The difference is specificity. Numbers, users, outcomes.

**Skills section:** List languages and tools you're genuinely comfortable with. Don't list 15 technologies you used once in a tutorial. Five or six that you can actually use in an interview setting is more honest and more convincing.

## Nail the behavioral interview

Companies hiring interns with no experience put extra weight on behavioral signals. They want to know: Is this person motivated? Can they learn quickly? Are they coachable?

Prepare stories about:

- **A hard problem you solved** — Doesn't have to be at a job. A tricky bug in a class project counts.
- **Working on a team** — Group projects, hackathons, open source. Show you can collaborate.
- **Learning something on your own** — Taught yourself a framework? Figured out deployment? Built something outside of class requirements? That initiative matters.

Use the STAR format (Situation, Task, Action, Result) to keep your answers structured and under two minutes each.

## Apply early and apply broadly

The conversion rate from application to interview is around 5-10% for experienced candidates. For someone with no experience, assume it's lower. That means you need volume.

**Set a daily target.** Three applications per day is sustainable. Over a month, that's 90 applications. You'll likely get 5-10 responses, which is all you need.

**Apply as soon as roles open.** Many companies review applications on a rolling basis. Applying in week one versus week eight for the same role can be the difference between getting an interview and getting auto-rejected.

**Track everything.** Use a spreadsheet: company, role, date applied, status, follow-up date. It keeps you organized and prevents you from accidentally applying twice.

## The secret nobody talks about

Here it is: most companies hiring interns expect you to know very little. They're investing in your potential, not your current skill set. If you can write basic code, understand data structures, communicate clearly, and show genuine enthusiasm for learning — that's enough for most intern programs.

The students who don't get internships aren't the ones who lack experience. They're the ones who either don't apply broadly enough, apply too late, or don't prepare for the interview format.

Start with one project, target 50+ companies that aren't FAANG, and prepare your stories. The math works out.

Browse [internship openings](/jobs/internships) and [entry-level SWE roles](/jobs/new-grad) on Reblet — we post new ones daily.`,
  },
  {
    slug: "how-to-use-linkedin-for-swe-jobs",
    title: "How to Actually Use LinkedIn to Get a SWE Job",
    description:
      "LinkedIn is noisy, but it still works if you use it right. Here's what to do and what to skip.",
    date: "2026-10-10",
    readTime: "5 min read",
    content: `LinkedIn gets a lot of hate from developers. The feed is full of humble-brag posts and "I'm thrilled to announce" spam. But here's the thing — it still works for getting jobs. You just have to use it differently than most people do.

## Your profile

Most LinkedIn profiles are bad. They read like a copy-paste of a resume, which itself was probably bad. Here's what actually matters:

**Headline:** Don't just put "Computer Science Student at State University." Put what you want to do: "Software Engineer | CS @ State University | Building tools with React and Python." Recruiters search by keywords, and your headline is the first thing they see.

**About section:** Two or three sentences. What you're into, what you're looking for, and one thing that makes you interesting. Not a wall of text. Not your life story.

**Experience:** Same rules as your resume — projects first, impact-focused bullets, include numbers where you can. But on LinkedIn you have more room, so you can add a bit more context than a resume bullet.

**Skills section:** Add every relevant technology. Recruiters filter by skills. If you know Python but it's not in your skills section, you won't show up in their search. It takes two minutes to add 15 skills.

## Finding jobs

The LinkedIn job board is... fine. It's not the best and it's not the worst. The problem is that every popular posting has 200+ applicants within 48 hours.

**Use filters aggressively.** Set the date to "Past week" to find fresh postings. Filter by experience level (Entry level, Internship). Filter by location if you care about it.

**Set up job alerts.** Search for "software engineer new grad" or "software engineering intern," then click the bell icon to get daily emails with new matches. This is actually LinkedIn's most useful feature — you see postings before they get 500 applicants.

**Check company pages directly.** If there are 10 companies you really want to work at, follow them and check their LinkedIn job tabs regularly. Sometimes postings show up on company pages before they hit the main job board.

## Networking (without being weird about it)

The word "networking" makes developers cringe, but it doesn't have to mean sending cold DMs that say "Hello sir/ma'am, I am very interested in your company."

**Connect after real interactions.** Met someone at a career fair? Attended a tech talk? Had someone review your PR in open source? Connect with them and mention the context. That's it. Don't pitch anything.

**Message recruiters at companies you've applied to.** After you apply, find the recruiter for that team and send a short message: "Hi [Name], I just applied to the [Role] position. I'm a CS senior at [School] with experience in [relevant thing]. I'd love to chat if the role is still open." This actually works — recruiters get measured on hires, so they want to hear from qualified candidates.

**Don't spam.** Don't send the same message to 50 people. Don't ask strangers for referrals without any prior interaction. Don't post engagement-bait content. These approaches burn bridges faster than they build them.

## What to skip

**LinkedIn Learning.** Your time is better spent on LeetCode, building projects, or reading actual documentation.

**"Open to Work" banner.** Controversial take, but the green banner can sometimes signal desperation to recruiters. Instead, use the private "Open to Work" setting — it shows your status to recruiters but not to your network.

**Commenting on viral posts.** Unless you genuinely have something to add, don't comment on posts just to get visibility. Recruiters aren't scanning comment sections.

**Premium.** Probably not worth it as a student or new grad. The InMail credits are the only useful feature, and you can usually find recruiter emails through other channels.

## The bottom line

LinkedIn is a tool, not a strategy. Use it to make yourself findable, apply to jobs early, and make warm connections — then close the tab and go back to actually preparing for interviews.

For a less noisy alternative, check out [Reblet's job board](/jobs) — we curate SWE roles for interns and new grads specifically, so you skip the noise.`,
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}

export function getAllPosts(): BlogPost[] {
  return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
