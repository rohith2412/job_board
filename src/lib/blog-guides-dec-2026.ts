import type { BlogPost } from "./blog";

// Ten guides added in December 2026. The content uses the blog's small markdown subset: ## and ### headings,
// paragraphs, "- " and "1. " lists (one line per item), pipe tables, **bold** and [links](/path).

export const decemberGuides: BlogPost[] = [
  {
    slug: "software-engineering-internship-cover-letter-examples",
    title: "Software Engineering Internship Cover Letter: Template and 3 Examples That Get Read",
    seoTitle: "SWE Internship Cover Letter: Template and 3 Examples",
    description:
      "When a cover letter matters for a software engineering internship, a five-part template, and three short examples you can adapt in ten minutes.",
    date: "2026-12-11",
    readTime: "8 min read",
    keywords: [
      "software engineering internship cover letter",
      "cover letter for software engineering intern",
      "internship cover letter example computer science",
      "cover letter for internship with no experience",
      "software developer intern cover letter",
    ],
    faqs: [
      {
        q: "Do software engineering internships need a cover letter?",
        a: "Most don't require one, and many recruiters skim or skip them. Write one when the application asks for it, when the company is small or mission-driven, or when you need to explain something your resume can't, like a career switch or why you're applying from another city.",
      },
      {
        q: "How long should an internship cover letter be?",
        a: "Three short paragraphs, roughly 150 to 250 words. It should fit on a phone screen without much scrolling. Recruiters read it in under a minute, so every sentence has to earn its place.",
      },
      {
        q: "What do I write in a cover letter if I have no experience?",
        a: "Lead with a project, a class or a hackathon where you built something real, and say what it does and what you learned. Then connect it to something specific about the company or team. Concrete work beats general enthusiasm.",
      },
      {
        q: "Should I use the same cover letter for every company?",
        a: "Keep the middle paragraph about your work the same, and rewrite the first and last paragraphs for each company. That takes about ten minutes per application and reads far better than a fully generic letter.",
      },
    ],
    content: `Most software engineering internships don't need a cover letter. But when an application asks for one, or when you're applying to a small team where a person reads every application, a good one can move you from "maybe" to "interview".

The bar is low. Most cover letters are generic, long and about the applicant's dreams. A short letter that shows you built something and know what the company does already stands out.

## When a cover letter is worth writing

- The application has a required cover letter field.
- The company is a startup or small team, where the hiring manager often reads applications directly.
- You need to explain something: switching from another major, applying from a different country, or graduating off-cycle.
- You have a genuine connection to the product: you use it, you've built on its API, or you met the team at an event.

If none of these apply and the field is optional, put the time into your resume and a referral request instead. Our guide on [how to ask for a referral](/blog/how-to-ask-for-a-referral-linkedin-email-templates) has templates for that.

## The five-part template

1. **Greeting.** Use the hiring manager's or recruiter's name if you can find it. Otherwise "Hi [Company] team" is fine.
2. **Opening line.** The role you're applying for and one specific reason you want this company, not any company.
3. **Proof.** One or two projects or experiences, with what you built, the tools you used and a result.
4. **Fit.** One sentence connecting your proof to what the team works on.
5. **Close.** Thank them, say you'd love to talk, and sign off with your name, email and a link to your GitHub or portfolio.

Keep it to three paragraphs. If you're over 250 words, cut the adjectives first.

## Example 1: first internship, project-based

Hi Acme team,

I'm a second-year computer science student at the University of Waterloo applying for the Backend Software Engineering Intern role. I've used Acme's public API to build a small budgeting tool, and I'd love to work on the systems behind it.

This term I built a REST API in Go that syncs bank transactions for about 40 classmates, with Postgres, background jobs for retries and a test suite that runs on every pull request. Getting the retry logic right taught me more about idempotency than any class has.

Your team's work on payment reliability is exactly the kind of problem I want to spend a summer on. Thank you for reading, and I'd be glad to talk about the role. You can see the code at github.com/yourname.

Best,
Your Name

## Example 2: switching from another major

Hi Priya,

I'm applying for the Software Engineering Intern role on the data platform team. I'm a mechanical engineering student who moved into software over the last year, and I'm looking for a team where I can keep building on that.

I taught myself Python through lab work, then built a tool that cleans sensor data from our robotics club's test runs and turns a three-hour manual job into a two-minute script. I've since finished data structures and algorithms and built two more projects with Python and SQL.

I'd bring a habit of testing things against real hardware data, and I'm keen to learn how your team runs pipelines at scale. Thanks for your time.

Best,
Your Name

## Example 3: a short one for an optional field

Hi Northwind team,

I'm applying for the Summer 2027 Software Engineering Intern role. I've been using Northwind's CLI for my own side projects for a year, and I recently opened a small pull request to fix a typo in its docs, which made me want to work on the tool itself.

Most recently I built a React and TypeScript app for tracking study groups, used by about 60 students in my program. I'd love to bring that product focus to your developer tools team.

Thanks for reading,
Your Name

## Mistakes that get cover letters skipped

- **Starting with "My name is…"** Your name is already on the application.
- **Repeating your resume.** Pick one project and tell the story behind it instead.
- **Generic praise.** "Your innovative company" could be about anyone. Name the product, team or problem.
- **Wrong company name.** If you reuse letters, check the name twice. It happens more than you'd think.
- **Too long.** Anything over a page won't be read.

## Keep your letters organised

Save each letter next to the application it belongs to so you can reread it before the interview. The free Job applications template in [Reblet Notes](/notes) gives you a row per company for the date you applied and the next step, and you can keep each letter in a page alongside it.

## Find roles to apply to

Browse reviewed [software engineering internships](/jobs/internships) and [new grad roles](/jobs/new-grad) on Reblet, and set up [job alerts](/alerts) so new roles reach your inbox while they're still fresh. Applying early matters more than any cover letter.`,
  },
  {
    slug: "how-many-leetcode-problems-for-internship-study-plan",
    title: "How Many LeetCode Problems Do You Need for an Internship? An 8-Week Study Plan",
    seoTitle: "How Many LeetCode Problems for an Internship? 8-Week Plan",
    description:
      "How many LeetCode problems most students need before internship interviews, which patterns matter most, and a week-by-week plan that fits around classes.",
    date: "2026-12-11",
    readTime: "10 min read",
    keywords: [
      "how many leetcode problems for internship",
      "leetcode study plan",
      "leetcode patterns",
      "how to prepare for coding interviews",
      "leetcode for beginners",
      "dsa preparation plan",
    ],
    faqs: [
      {
        q: "How many LeetCode problems should I solve before applying to internships?",
        a: "There's no magic number, but many students feel ready after about 100 to 150 problems spread across the common patterns, mostly easy and medium. Solving 150 problems you understand is worth far more than 400 you memorised.",
      },
      {
        q: "Should I do easy or medium LeetCode problems?",
        a: "Start with easy problems for each new pattern until you can solve them without hints, then move to mediums. Most internship coding interviews and online assessments are at the easy to medium level.",
      },
      {
        q: "How long should I spend on one problem before looking at the solution?",
        a: "Around 20 to 30 minutes. If you have no working idea by then, read the solution, close it, and write the code yourself from memory. Mark the problem and solve it again a week later.",
      },
      {
        q: "Which programming language should I use for LeetCode?",
        a: "Use the language you're most fluent in. Python is popular because it's short, but Java, C++ and JavaScript are all accepted almost everywhere. Fluency matters more than the language itself.",
      },
    ],
    content: `"How many LeetCode problems do I need?" is the most common question students ask before internship season. The honest answer: fewer than you think, as long as you do them the right way.

What interviewers test is whether you can recognise a pattern, explain your approach and write working code while talking. You learn that by covering the core patterns well, not by grinding hundreds of random problems.

## The short answer

| Goal | Problems | Mix |
| --- | --- | --- |
| Pass most online assessments | 60 to 100 | Mostly easy, some medium |
| Internship interviews at most companies | 100 to 150 | About 40% easy, 60% medium |
| Very competitive internships | 150 to 250 | Mostly medium, a few hard |

These are rough ranges, not targets. Someone who can explain 120 problems clearly will do better than someone who rushed through 300.

## The patterns that come up most

- **Arrays and hashing:** counting, lookups, two-sum style problems.
- **Two pointers:** sorted arrays, palindromes, pairs that meet a condition.
- **Sliding window:** longest or shortest substring or subarray with a property.
- **Stacks:** matching brackets, next greater element, monotonic stacks.
- **Binary search:** on arrays, and on the answer itself.
- **Linked lists:** reversal, fast and slow pointers, merging.
- **Trees:** depth-first and breadth-first traversal, recursion on subtrees.
- **Graphs:** BFS, DFS, connected components, topological sort.
- **Heaps:** top K elements, merging sorted lists.
- **Dynamic programming:** start with 1D problems like climbing stairs and house robber.

If you only have time for some, do the first seven well. Graphs, heaps and dynamic programming appear more in later rounds and at more competitive companies.

## The 8-week plan

This plan assumes about an hour a day on weekdays and a bit more on weekends, which fits around a full course load.

| Week | Focus | Problems |
| --- | --- | --- |
| 1 | Arrays, hashing, Big O basics | 12 easy |
| 2 | Two pointers and sliding window | 8 easy, 6 medium |
| 3 | Stacks and binary search | 6 easy, 8 medium |
| 4 | Linked lists | 6 easy, 8 medium |
| 5 | Trees | 6 easy, 10 medium |
| 6 | Graphs and heaps | 4 easy, 10 medium |
| 7 | 1D dynamic programming | 4 easy, 10 medium |
| 8 | Mixed review and mock interviews | 15 medium, timed |

That's around 130 problems. In week 8, stop learning new topics. Re-solve problems you marked as hard, and do timed sessions that feel like a real assessment.

## How to practise so it sticks

1. Read the problem and say the brute force approach out loud first.
2. Give yourself 20 to 30 minutes to find a better approach.
3. If you're stuck, read the solution, then close it and write the code yourself.
4. Write one line in your notes: the pattern and the key idea.
5. Re-solve every problem you needed help with a week later.

That one-line note is what makes the difference. After eight weeks you'll have a page per pattern that you can skim the night before an interview. The free LeetCode tracker template in [Reblet Notes](/notes) is built for exactly this, and our guide to [organising placement prep with notes templates](/blog/placement-preparation-plan-notes-templates) shows how to set it up.

## Practise talking, not just coding

In a real interview you have to explain while you type. Once a week, solve a problem out loud with a friend, or record yourself. You'll notice quickly where you go quiet or jump straight to code without explaining.

Before your first interviews, read [technical interview mistakes everyone makes](/blog/technical-interview-mistakes-to-avoid) and [how to prepare for online assessments](/blog/how-to-prepare-for-online-assessments-coding-tests).

## Don't wait until you feel ready

Applications open months before interviews. Start applying in week 3 or 4 of your plan, not after week 8. By the time online assessments arrive, you'll be ready. Our [Summer 2027 internship timeline](/blog/when-to-apply-summer-2027-internships-timeline) shows when roles open, and you can browse [open internships on Reblet](/jobs/internships) today.`,
  },
  {
    slug: "system-design-interview-for-new-grads",
    title: "System Design for New Grads: What Interviewers Actually Expect (and How to Prepare)",
    seoTitle: "System Design Interview for New Grads: What to Expect",
    description:
      "Whether new grads get system design interviews, what interviewers look for at entry level, the concepts to learn first, and a simple framework for answering.",
    date: "2026-12-11",
    readTime: "9 min read",
    keywords: [
      "system design interview new grad",
      "system design for beginners",
      "do new grads get system design interviews",
      "system design interview framework",
      "entry level system design questions",
    ],
    faqs: [
      {
        q: "Do new grad software engineers get system design interviews?",
        a: "Sometimes. Many large companies skip full system design rounds for new grads and focus on coding, but some include a lighter design or object-oriented design round, and startups often ask a practical 'how would you build this' question. It's worth preparing the basics either way.",
      },
      {
        q: "What do interviewers expect from a new grad in system design?",
        a: "Clear thinking more than deep expertise. They want to see you ask clarifying questions, sketch a reasonable design with a client, server, database and maybe a cache, and talk sensibly about trade-offs. Nobody expects a new grad to design a global system from memory.",
      },
      {
        q: "How long does it take to prepare for system design as a new grad?",
        a: "Two to three weeks of a few hours a week is usually enough to learn the core building blocks and practise five or six common questions. Focus on understanding why each component exists rather than memorising diagrams.",
      },
    ],
    content: `System design interviews sound scary when you've only built class projects. The good news: at new grad level, interviewers aren't looking for an architect. They want to see that you can think through a problem, make reasonable choices and explain them.

## Will you even get one?

It depends on the company.

| Company type | What to expect |
| --- | --- |
| Large tech companies | Usually coding-focused for new grads. Some add a light design or object-oriented design round. |
| Mid-size companies | Often one practical design question, like designing an API or a feature. |
| Startups | Frequently a "how would you build our product" conversation, sometimes with real code. |

Check the interview process in the recruiter's email, and ask if it isn't clear. "What will the rounds cover?" is a normal question.

## What interviewers look for at entry level

- **Clarifying questions.** Who uses this? How many users? What matters most: speed, cost or reliability?
- **A working first design.** Client, server, database. Get something end to end before optimising.
- **Sensible trade-offs.** Why SQL or NoSQL here? Why add a cache? What happens if a server dies?
- **Communication.** Talking through your thinking, and changing your design when given new information.

## The building blocks to learn first

- **Client and server:** how a request travels, and what an API endpoint looks like.
- **Databases:** tables, indexes, when to choose a relational database and when a key-value store fits.
- **Caching:** what to cache, where, and why stale data matters.
- **Load balancers:** spreading traffic across several servers.
- **Queues:** doing slow work in the background, like sending emails.
- **Storage for files:** keeping images and videos in object storage rather than the database.
- **Scaling basics:** vertical versus horizontal scaling, replicas and sharding at a high level.

You don't need to know every tool by name. Explaining why you'd add a queue is worth more than naming a specific one.

## A simple framework for any question

1. **Clarify (3 to 5 minutes).** Ask about users, scale and the most important features. Write down two or three core features.
2. **Design the API (5 minutes).** List the main endpoints, like creating a post or fetching a feed.
3. **Draw the basic design (10 minutes).** Client, server, database. Walk through one request.
4. **Model the data (5 minutes).** The main tables or collections and their key fields.
5. **Improve it (10 minutes).** Add a cache, a queue or replicas where they solve a real problem you've named.
6. **Wrap up.** Summarise, mention what you'd do with more time, and ask if they'd like to go deeper anywhere.

## Practice questions for new grads

- Design a URL shortener.
- Design a to-do list app with sharing.
- Design a simple chat app.
- Design a parking lot system (a common object-oriented design question).
- Design the backend for a job board with search and saved jobs.
- Design a rate limiter for an API.

Practise each one out loud in 30 to 40 minutes. Draw on paper or a whiteboard tool, because that's how real rounds work.

## Use your own projects

The best preparation is explaining something you built. Pick your strongest project and be ready to answer: how does a request flow through it, where is the data stored, what would break with 100 times more users, and what would you change? Interviewers often ask about your projects before or instead of a formal design question. Our guide to [side projects that actually get you hired](/blog/side-projects-that-actually-get-you-hired) covers what makes a project worth talking about.

## Next steps

Pair design practice with coding practice using our [8-week LeetCode study plan](/blog/how-many-leetcode-problems-for-internship-study-plan), and browse [new grad software engineering jobs](/jobs/new-grad) to see which companies are hiring now.`,
  },
  {
    slug: "how-to-negotiate-new-grad-software-engineer-offer",
    title: "How to Negotiate a New Grad Software Engineer Offer (With Scripts)",
    seoTitle: "How to Negotiate a New Grad Offer: Scripts and Tips",
    description:
      "Whether you can negotiate a new grad offer, what's usually flexible, how to ask without risking the offer, and email scripts you can copy.",
    date: "2026-12-11",
    readTime: "9 min read",
    keywords: [
      "how to negotiate new grad offer",
      "negotiate software engineer offer",
      "new grad salary negotiation email",
      "can you negotiate a new grad offer",
      "offer negotiation script",
      "competing offers negotiation",
    ],
    faqs: [
      {
        q: "Can new grads negotiate their job offer?",
        a: "Often, yes, especially at larger companies and when you have a competing offer. Some companies have fixed new grad packages and will say so. Asking politely almost never leads to an offer being withdrawn at reputable companies.",
      },
      {
        q: "What parts of a new grad offer are negotiable?",
        a: "The signing bonus and stock are usually the most flexible. Base salary can move a little at some companies. Start date, relocation support and the deadline to decide are also often negotiable.",
      },
      {
        q: "Should I negotiate without a competing offer?",
        a: "You can, but keep it modest and fact-based. Point to market data for the role and location, or to specific reasons like relocation costs. A competing offer gives you much more leverage.",
      },
      {
        q: "How do I ask for more time to decide on an offer?",
        a: "Thank them, say you're excited, and ask for a specific new date. For example: 'I'm finishing interviews with two companies and expect answers by the 20th. Would it be possible to extend my deadline to the 22nd?' Specific requests are granted more often than open-ended ones.",
      },
    ],
    content: `Getting your first offer feels like the finish line, so many new grads accept on the spot. But a short, polite negotiation is normal in tech hiring, and it can be worth a meaningful amount over your first year.

You don't need to be aggressive. You need to be prepared, specific and friendly.

## What's usually negotiable

| Part of the offer | How flexible it tends to be |
| --- | --- |
| Signing bonus | Often the most flexible |
| Stock or equity | Often flexible at larger companies |
| Base salary | Sometimes, usually within a band |
| Start date | Usually flexible |
| Relocation support | Sometimes |
| Decision deadline | Often flexible if you ask early |

Some companies have fixed new grad packages and will tell you so. That's fine. You've lost nothing by asking.

To know whether an offer is fair, compare it to market data for the same level and city. Our [new grad software engineer salary guide](/blog/new-grad-software-engineer-salary-guide-2027) breaks down base, stock and bonus.

## Before you negotiate

1. **Get the full offer in writing.** Base, bonus, stock, vesting schedule and benefits.
2. **Know your number.** Decide what would make you sign today.
3. **Line up your leverage.** A competing offer, interviews in progress, or clear market data.
4. **Stay excited.** Recruiters push harder for candidates who clearly want to join.

## Script 1: you have a competing offer

Hi Sam,

Thank you again for the offer. I'm really excited about the team and the work on payments.

I've also received an offer from another company with a total first-year package that's higher, mainly through a larger signing bonus. Acme is my first choice, and if you could close some of that gap, I'd be ready to sign this week.

Would there be any flexibility on the signing bonus or stock?

Best,
Your Name

## Script 2: no competing offer

Hi Sam,

Thank you for the offer. I'm excited about the role and the team.

Based on what I've seen for new grad software engineers in Seattle, and the cost of relocating from Toronto, I was hoping we could look at the signing bonus. Is there any flexibility there?

Either way, I'm very grateful for the offer and looking forward to your thoughts.

Best,
Your Name

## Script 3: asking for more time

Hi Sam,

Thank you so much for the offer. I'm finishing interviews with two other companies and expect to hear back by the 20th. Would it be possible to extend my deadline to the 22nd so I can make a fully informed decision?

Thanks for understanding,
Your Name

## Things to avoid

- **Inventing offers.** Recruiters may ask for details. Only mention what's real.
- **Negotiating everything at once.** Pick one or two items that matter most.
- **Going silent.** Reply within a day or two, even if it's just to say you're thinking.
- **Accepting and then reneging.** Backing out after accepting damages your reputation and is unfair to the company and other candidates.
- **Ultimatums.** "Match this or I walk" rarely helps a new grad.

## Keep your offers side by side

Comparing offers is easier in a table: base, bonus, stock per year, location, team and start date. A table in a free [Reblet Notes](/notes) page works well for this.

## Still looking?

If you're still collecting offers, browse [new grad roles on Reblet](/jobs/new-grad) and read [how to get hired as a 2027 new grad](/blog/new-grad-software-engineer-jobs-2027-how-to-get-hired).`,
  },
  {
    slug: "how-to-get-a-return-offer-from-your-internship",
    title: "How to Get a Return Offer From Your Software Engineering Internship",
    seoTitle: "How to Get a Return Offer From Your SWE Internship",
    description:
      "What managers look at when deciding return offers, a week-by-week plan for a 12-week internship, and how to handle the conversation at the end.",
    date: "2026-12-11",
    readTime: "8 min read",
    keywords: [
      "how to get a return offer",
      "internship return offer",
      "return offer software engineering intern",
      "how to succeed in a software engineering internship",
      "internship tips software engineer",
    ],
    faqs: [
      {
        q: "What decides whether an intern gets a return offer?",
        a: "Usually three things: whether you delivered your project, how you worked with the team (asking good questions, taking feedback, communicating progress), and whether the company has headcount. You control the first two.",
      },
      {
        q: "Is it okay to ask my manager about a return offer?",
        a: "Yes. Ask in your midpoint check-in what you'd need to do to get a return offer, and mention it again near the end. Managers generally appreciate interns who are clear about wanting to come back.",
      },
      {
        q: "What if I don't get a return offer?",
        a: "It's often about headcount rather than your work. Ask your manager for feedback and whether they'd be a reference, add the project to your resume with concrete results, and start applying to new grad roles right away.",
      },
    ],
    content: `A return offer is the easiest path to a full-time job: no resume screen, no online assessment, often no final interviews. Most of it comes down to what you do in the first few weeks and how clearly you communicate.

## What managers actually evaluate

- **Delivery.** Did you ship your project, or a clear part of it?
- **Ramp-up.** How quickly you learned the codebase and tools.
- **Ownership.** Whether you drove your work forward or waited to be told what to do next.
- **Communication.** Regular updates, asking for help at the right time, writing things down.
- **Feedback.** Whether you took code review comments and improved.

Notice that "being the strongest coder" isn't on the list on its own. Interns who communicate well and finish things are the ones who come back.

## A plan for a 12-week internship

| Weeks | Focus |
| --- | --- |
| 1 to 2 | Set up your environment, read the design docs, ship a tiny first change |
| 3 to 4 | Agree on your project scope and milestones in writing |
| 5 to 6 | Build the core of the project, with regular code reviews |
| 6 | Midpoint review: ask directly what "great" looks like and about return offers |
| 7 to 10 | Finish the main work, handle edge cases, add tests |
| 11 | Write up results and prepare your demo |
| 12 | Present, hand over cleanly, thank people |

## Habits that make the difference

1. **Ship something in week one.** A small bug fix or docs change gets you through the whole process early.
2. **Write a weekly update.** Three lines: what you did, what's next, where you're blocked. Send it to your manager and mentor every Friday.
3. **Time-box being stuck.** Try for an hour, write down what you tried, then ask. Managers worry more about interns who stay stuck silently than ones who ask.
4. **Keep a work log.** Note what you shipped and decided each day. It makes your final presentation and your resume bullet points easy.
5. **Meet people outside your team.** Short chats with engineers on other teams help if your team has no headcount.

The weekly update and work log both fit well in a single notes page. A free page in [Reblet Notes](/notes) works for this, or any doc your team uses.

## The midpoint conversation

At your midpoint check-in, ask:

- "How am I doing compared to what you'd expect from a strong intern?"
- "What would I need to do in the second half to get a return offer?"
- "Is there anything I should do differently?"

Then do exactly that, and mention it in your final review.

## Your final presentation

Keep it to about ten minutes: the problem, what you built, a short demo, the result (faster, fewer errors, a new feature used by a team), and what's left. Practise it with your mentor first.

## If the offer doesn't come

Headcount decisions are often outside your manager's control. Ask for feedback and a reference, add the project to your resume with concrete results, and start applying straight away. Browse [new grad software engineering jobs](/jobs/new-grad) and read our guide to [standing out with achievements, not skill lists](/blog/stand-out-to-recruiters-achievements-not-skills).`,
  },
  {
    slug: "no-internship-for-summer-2027-what-to-do",
    title: "No Internship for Summer 2027? 9 Things to Do Instead",
    seoTitle: "No Internship for Summer 2027? 9 Things to Do Instead",
    description:
      "Still without a software engineering internship for summer 2027? Where to look late in the season, and what to do with your summer so you're stronger next cycle.",
    date: "2026-12-11",
    readTime: "8 min read",
    keywords: [
      "no internship summer 2027",
      "what to do if you don't get an internship",
      "late internship applications",
      "internships still hiring",
      "summer without internship computer science",
    ],
    faqs: [
      {
        q: "Is it too late to get a summer 2027 internship in the spring?",
        a: "No. Large companies fill many roles in the fall, but startups, mid-size companies, research labs and smaller firms keep hiring through the spring, and some roles open when other candidates decline offers. Keep applying until summer starts.",
      },
      {
        q: "Does not having an internship hurt my chances next year?",
        a: "Less than people fear. Recruiters care about what you can show: projects, research, open source or part-time work. A summer spent building something real and well documented can be just as strong on a resume.",
      },
      {
        q: "What's the best thing to do with a summer without an internship?",
        a: "Build one substantial project that real people use, or contribute to an open source project, while continuing to apply. Pair that with steady interview practice so you're ready for the next recruiting season.",
      },
    ],
    content: `If it's spring and you still don't have an internship, you're not alone, and your summer isn't wasted. Plenty of students land roles late in the season, and plenty more use the summer to come back much stronger the next year.

Here's what to do, in order.

## 1. Keep applying, but change where you look

Big companies fill most internship roles early. Late in the season, the openings are at:

- Startups and mid-size companies that hire closer to the start date.
- Research labs at your university.
- Non-tech companies with software teams: banks, retailers, healthcare, government.
- Roles that reopen when someone declines an offer.

Browse [open internships on Reblet](/jobs/internships), check the [companies still hiring](/blog/companies-still-hiring-swe-interns-november-2026) list, and turn on [job alerts](/alerts) so new roles reach you the day they're posted.

## 2. Ask your professors about research

Many professors take students for summer research, paid or for credit. Email two or three whose work interests you, mention a paper or project of theirs, and say what you can help with.

## 3. Build one project people actually use

One real project beats five tutorials. Pick a problem you or your friends have, build it, put it online and get ten people using it. Our guide to [side projects that actually get you hired](/blog/side-projects-that-actually-get-you-hired) has ideas and what to put in the README.

## 4. Contribute to open source

Start with documentation fixes and "good first issue" labels on tools you already use. A few merged pull requests in a well-known project is a strong signal to recruiters.

## 5. Freelance or help a local business

A website, an internal tool or an automation for a small business is real client work. Get a short written testimonial at the end.

## 6. Take a part-time or campus job with code in it

Teaching assistant roles, IT help desks and campus web teams all count, especially if you can automate part of the work.

## 7. Practise interviews every week

Use the summer to get properly ready for next season with our [8-week LeetCode study plan](/blog/how-many-leetcode-problems-for-internship-study-plan) and practise behavioral answers with our [STAR examples](/blog/behavioral-interview-questions-software-engineers-star-answers).

## 8. Fix your resume and LinkedIn

Rewrite bullets around results, not responsibilities. Get your profile rated with [Reblet's AI profile rating](/rank) and read [how to use LinkedIn for SWE jobs](/blog/how-to-use-linkedin-for-swe-jobs).

## 9. Plan next season now

Applications for the following summer open as early as July and August. Read the [internship timeline](/blog/when-to-apply-summer-2027-internships-timeline), make a list of 30 target companies, and track them in a notes page so you're ready the day roles open.

## What to say about it in interviews

Be matter-of-fact: "I didn't land an internship that summer, so I built X, which now has Y users," or "I worked with Professor Z on research into…". Interviewers respect students who used the time well far more than a gap they have to ask about.`,
  },
  {
    slug: "data-science-internships-2027-guide",
    title: "Data Science Internships 2027: Roles, Skills, Interviews and Where to Apply",
    seoTitle: "Data Science Internships 2027: Skills and How to Apply",
    description:
      "The different kinds of data science internships, the skills each one tests, what the interviews look like, and projects that help you get hired for summer 2027.",
    date: "2026-12-11",
    readTime: "10 min read",
    keywords: [
      "data science internships 2027",
      "data science internship summer 2027",
      "data analyst internship",
      "how to get a data science internship",
      "data science interview questions for interns",
      "data science projects for resume",
    ],
    faqs: [
      {
        q: "What skills do I need for a data science internship?",
        a: "SQL and Python are expected almost everywhere, along with statistics basics like distributions, hypothesis testing and regression. Product-focused roles add experiment design and metrics; machine learning roles add model training and evaluation.",
      },
      {
        q: "Can I get a data science internship as an undergraduate?",
        a: "Yes, though many data science internships favour graduate students. Undergraduates do well in data analyst, product analytics and data engineering internships, which test SQL, Python and practical analysis more than research experience.",
      },
      {
        q: "What do data science internship interviews include?",
        a: "Usually a SQL test, a Python or statistics round, and a case question about a product or metric. Machine learning roles may add a modelling discussion, and some companies give a take-home analysis.",
      },
    ],
    content: `"Data science internship" covers several quite different jobs. Knowing which one you're applying to changes what you should study and which projects belong on your resume.

## The main kinds of roles

| Role | What you'd do | What they test |
| --- | --- | --- |
| Data analyst intern | Dashboards, reports, answering business questions | SQL, spreadsheets, clear communication |
| Product data science intern | Metrics, A/B tests, product decisions | SQL, statistics, product sense |
| Machine learning data science intern | Building and evaluating models | Python, ML basics, statistics |
| Data engineering intern | Pipelines, data quality, warehouses | SQL, Python, systems basics |

Read each job description carefully. A title that says data science may really be analytics, and the interview will follow the real work.

## Skills that matter most

- **SQL.** Joins, group by, window functions, subqueries. This shows up in nearly every interview.
- **Python.** pandas for data work, plus enough plain Python for a coding round.
- **Statistics.** Distributions, confidence intervals, hypothesis tests, regression, and when an A/B test result means something.
- **Experimentation.** How to design a test, pick a metric and spot problems like novelty effects.
- **Communication.** Turning an analysis into a clear recommendation in a few sentences.
- **Machine learning basics** for ML roles: train and test splits, overfitting, common models and how to evaluate them.

## What the interviews look like

1. **Online assessment:** SQL questions and sometimes Python or statistics multiple choice.
2. **Technical round:** live SQL, pandas or a statistics problem.
3. **Case or product round:** "Daily active users dropped 10% last week. How would you investigate?"
4. **Behavioral round:** projects, teamwork and how you handled ambiguity.

For the product case, a simple structure works well: clarify the metric, check for data or tracking problems, segment by platform, region and user type, form hypotheses, and say what you'd do next.

## Projects that help

- **An analysis with a decision at the end.** For example, which features predict whether a user keeps using an app, ending with a recommendation.
- **An A/B test write-up** using a public dataset, explaining the result and its limits.
- **A model with honest evaluation,** including what didn't work.
- **A small pipeline** that pulls data on a schedule and updates a dashboard.

Whatever you build, write it up clearly. A short README with the question, the data, the method and the answer matters as much as the code.

## When to apply

Data science internships follow roughly the same calendar as software roles, with many large companies opening in late summer and fall. See our [summer 2027 internship timeline](/blog/when-to-apply-summer-2027-internships-timeline). If you're also interested in modelling roles, our [machine learning and AI internships guide](/blog/machine-learning-ai-internships-2027-guide) covers those in depth.

## Where to find roles

Browse [internships on Reblet](/jobs/internships) and search for data, analytics or machine learning, check hiring companies on the [companies page](/companies), and ask the [Reblet community](/feed) which teams are taking interns this year.`,
  },
  {
    slug: "github-profile-that-gets-recruiters-attention",
    title: "How to Make Your GitHub Profile Stand Out to Recruiters (Students and New Grads)",
    seoTitle: "GitHub Profile Tips for Students: Stand Out to Recruiters",
    description:
      "What recruiters and engineers actually look at on a student's GitHub, how to write a profile README and project READMEs, and what to pin.",
    date: "2026-12-11",
    readTime: "7 min read",
    keywords: [
      "github profile for job search",
      "how to make github profile stand out",
      "github profile readme for students",
      "github for recruiters",
      "what to put on github for internship",
    ],
    faqs: [
      {
        q: "Do recruiters actually look at GitHub?",
        a: "Recruiters usually glance at it rather than read code, but engineers who interview you often look more closely, especially at smaller companies. A clean profile with two or three well-documented projects helps; an empty or messy one can raise questions.",
      },
      {
        q: "Does the GitHub contribution graph matter?",
        a: "Not much. A full green graph doesn't prove skill, and plenty of strong engineers have quiet graphs because their work is private. Focus on the quality of your pinned projects instead.",
      },
      {
        q: "Should I delete old or unfinished projects from GitHub?",
        a: "You don't need to delete them, but don't pin them. Archive old repositories or make tutorial copies private, and keep your pinned section for your best work.",
      },
    ],
    content: `Your GitHub link sits on your resume next to your name. Most recruiters will only spend a few seconds on it, and an engineer interviewing you might spend a few minutes. The goal is to make both of those visits count.

## What people actually look at

- **Your pinned repositories.** The first thing anyone sees.
- **The README of one project.** Does it explain what it is and show it working?
- **Recent activity.** Something in the last few months suggests you're still building.
- **Code quality, briefly.** Folder structure, readable names, a few tests.

Nobody reads every file. Make the first minute easy.

## Pin three to six real projects

Choose projects that show different skills, for example one full-stack app, one backend or systems project, and one data or tooling project. Leave out course assignments unless they're unusually strong, and skip tutorial clones.

For each pinned project, make sure:

- The name is clear, not "project-final-v2".
- The repository has a one-line description.
- There's a live link or a screenshot.

## Write READMEs that sell the project

A good project README answers five questions in this order:

1. **What is it?** One sentence.
2. **Why does it exist?** The problem it solves, and who uses it.
3. **What does it look like?** A screenshot, GIF or live link.
4. **How does it work?** The stack, and one interesting technical decision.
5. **How do I run it?** Short setup steps.

Add results where you can: "used by 40 students in my program", "cut processing time from 3 hours to 2 minutes". Our guide on [leading with achievements](/blog/stand-out-to-recruiters-achievements-not-skills) explains why numbers help.

## Add a short profile README

A profile README is a repository with the same name as your username. Keep it short:

- One line about you: "Third-year CS student at UBC, interested in backend and infrastructure."
- What you're working on now.
- Two or three links: your best project, your portfolio and your LinkedIn.
- How to reach you.

Skip long lists of every language you've touched, and skip the badge walls. They make it harder to see your work.

## Small things that look professional

- Commit messages that say what changed.
- A .gitignore so build files and secrets aren't committed. Never push API keys or passwords.
- A license on projects you want others to use.
- Basic tests on at least one project.
- Issues or a short roadmap showing what you'd build next.

## Link it everywhere

Put your GitHub on your resume, LinkedIn and Reblet profile. Get feedback on how you come across with [Reblet's AI profile rating](/rank), and if you want project ideas worth pinning, read [side projects that actually get you hired](/blog/side-projects-that-actually-get-you-hired). When your profile's ready, browse [internships](/jobs/internships) and [new grad roles](/jobs/new-grad).`,
  },
  {
    slug: "software-engineer-phone-screen-what-to-expect",
    title: "Software Engineer Phone Screen: What to Expect and How to Pass (Interns and New Grads)",
    seoTitle: "Software Engineer Phone Screen: What to Expect",
    description:
      "The two kinds of phone screens for internships and new grad roles, the questions they ask, a 45-minute technical screen minute by minute, and how to prepare.",
    date: "2026-12-11",
    readTime: "8 min read",
    keywords: [
      "software engineer phone screen",
      "technical phone screen",
      "recruiter phone screen questions",
      "phone interview software engineer intern",
      "how to pass a technical phone screen",
    ],
    faqs: [
      {
        q: "What questions are asked in a recruiter phone screen?",
        a: "Usually: tell me about yourself, why this company, what you're looking for, your graduation date, work authorization, location preferences and sometimes salary expectations. It's a fit and logistics check rather than a technical test.",
      },
      {
        q: "How hard is a technical phone screen?",
        a: "Usually one or two easy to medium coding problems in about 45 minutes, in a shared editor. The interviewer cares about your approach and communication as much as finishing.",
      },
      {
        q: "What should I do if I get stuck in a phone screen?",
        a: "Say what you're thinking, go back to a brute force solution, and try a small example by hand. Interviewers often give hints when you're clearly reasoning, and taking a hint well counts in your favour.",
      },
    ],
    content: `The phone screen is the first conversation after your application or online assessment. It's short, and it decides whether you get to the final rounds. There are two kinds, and they need different preparation.

## The recruiter screen

A 15 to 30 minute call with a recruiter. It's about fit and logistics, not code.

Expect questions like:

- Tell me about yourself.
- Why are you interested in this company?
- What kind of work are you looking for?
- When do you graduate, and when could you start?
- Do you need visa sponsorship?
- Which locations work for you?

Prepare a 60-second answer to "tell me about yourself". Our guide to [answering "tell me about yourself"](/blog/tell-me-about-yourself-answer-for-freshers-software-engineer) has a structure and examples. Have one specific reason you want this company, and a question to ask them, such as "What does the interview process look like from here?".

If they ask about salary expectations, it's fine to say you're focused on the role and would like to understand the full package first, or to give a range based on market data.

## The technical screen

Usually 45 to 60 minutes with an engineer, in a shared code editor. Most screens include one or two easy to medium problems.

A typical 45 minutes:

| Minutes | What happens |
| --- | --- |
| 0 to 5 | Introductions, a quick question about your background |
| 5 to 10 | The problem is shared; you ask clarifying questions |
| 10 to 15 | You explain an approach and its complexity |
| 15 to 35 | You code while talking, then test with examples |
| 35 to 40 | Follow-up: edge cases, optimisation or a second problem |
| 40 to 45 | Your questions for them |

## How to do well

1. **Repeat the problem back** in your own words and confirm inputs, outputs and edge cases.
2. **Say the brute force first,** then improve it. A working slow solution beats an unfinished fast one.
3. **Talk while you code.** Silence makes it hard for the interviewer to help or give credit.
4. **Test your code** by walking through a small example line by line.
5. **State the complexity** of your final solution.

## Set up for a remote screen

- A quiet room, a charged laptop and a wired or reliable connection.
- Headphones with a microphone.
- Your resume open in another window.
- Water nearby, and notifications turned off.
- Practise in a plain editor without autocomplete, since many shared editors don't have it.

## Prepare in the week before

- Solve ten to fifteen problems out loud, timed.
- Review the patterns you're weakest in, using our [LeetCode study plan](/blog/how-many-leetcode-problems-for-internship-study-plan).
- Read [technical interview mistakes everyone makes](/blog/technical-interview-mistakes-to-avoid).
- Prepare two stories about projects for the opening questions.

## After the call

Send a short thank-you to the recruiter within a day, and note what you were asked while it's fresh. Results usually arrive within one to two weeks. Meanwhile, keep applying: browse [internships](/jobs/internships) and [new grad roles](/jobs/new-grad) on Reblet.`,
  },
  {
    slug: "startup-vs-big-tech-for-new-grads",
    title: "Startup vs Big Tech for New Grads: How to Choose Your First Software Job",
    seoTitle: "Startup vs Big Tech for New Grads: How to Choose",
    description:
      "An honest comparison of startups and big tech for a first software engineering job: learning, pay, stability, mentorship and career options, plus questions to ask before you choose.",
    date: "2026-12-11",
    readTime: "8 min read",
    keywords: [
      "startup vs big tech new grad",
      "should i join a startup as a new grad",
      "big tech or startup first job",
      "startup equity for new grads",
      "choosing first software engineering job",
    ],
    faqs: [
      {
        q: "Is it better to start at a startup or big tech as a new grad?",
        a: "Neither is better for everyone. Big tech usually offers more structured mentorship, higher and more predictable pay and a recognised name. Startups usually offer broader responsibility and faster learning across the stack, with more risk. Choose based on the specific team and what you want to learn.",
      },
      {
        q: "Is startup equity worth it for new grads?",
        a: "Treat it as a lottery ticket rather than salary. Most startup equity ends up worth little, while a few outcomes are very large. Ask about the number of shares, the latest valuation, the vesting schedule and the exercise window before comparing it to cash.",
      },
      {
        q: "Can I move from a startup to big tech later?",
        a: "Yes. Engineers move both ways all the time. Strong, shipped work and the ability to pass interviews matter more than where you started.",
      },
    ],
    content: `Your first job shapes what you learn in your first few years, so it's worth choosing deliberately. The startup versus big tech question comes up constantly, and the honest answer is that the specific team matters more than the category. Still, the categories have real tendencies.

## The comparison

| | Big tech | Startup |
| --- | --- | --- |
| Pay | Higher and more predictable, with liquid stock | Lower cash, equity that may be worth a lot or nothing |
| Mentorship | Structured onboarding, many senior engineers | Varies widely; sometimes very hands-on, sometimes none |
| Scope | Deep work on one part of a large system | Broad work across the product and stack |
| Pace | Slower to ship, more process | Fast, with less process |
| Stability | Generally more stable | Higher risk of layoffs or shutdown |
| Resume signal | Widely recognised names | Strong if you can show what you built |
| Engineering practices | Mature tools, code review, testing | Varies; you may set them up yourself |

## When big tech makes sense

- You want structured mentorship and clear levels.
- You need a stable salary, for example to pay off loans or support family.
- You need visa sponsorship, which large companies usually handle more routinely.
- You want to learn how large systems are built and run.

## When a startup makes sense

- You want broad responsibility early and to ship things users see quickly.
- You're interested in founding a company or working at early-stage teams later.
- You've found a team with strong engineers who will actually mentor you.
- You can handle more risk to income and job stability.

## Questions to ask before choosing

For any company:

- Who would my manager and mentor be, and how much time do they spend with new engineers?
- What would I work on in my first three months?
- How does code review work, and how often do engineers ship?

For startups specifically:

- How much runway does the company have?
- How many shares would I get, what was the latest valuation, and what's the vesting schedule?
- How long would I have to buy my options if I leave?
- How many engineers are there, and how senior are they?

## Compare the whole offer

Put the offers side by side: base, bonus, the realistic yearly value of stock, location, team and the questions above. A simple table in [Reblet Notes](/notes) makes this quick, and our [new grad salary guide](/blog/new-grad-software-engineer-salary-guide-2027) shows typical ranges. If you have room to improve an offer, read [how to negotiate a new grad offer](/blog/how-to-negotiate-new-grad-software-engineer-offer).

## The bottom line

Pick the team where you'll learn the most from people better than you, doing work you'll be proud to explain in your next interview. You can move between startups and big tech later; plenty of engineers do. Browse [new grad roles on Reblet](/jobs/new-grad), see who's hiring on the [companies page](/companies), and if remote work matters to you, read [remote vs in-office for new grads](/blog/remote-vs-in-office-new-grad).`,
  },
];
