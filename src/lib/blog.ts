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
  {
    slug: "free-notion-alternative-for-students",
    title: "Free Notion Alternative for Students: Notes, To-Do Lists and Job Trackers in One Place",
    seoTitle: "Free Notion Alternative for Students: Notes, To-Dos and Job Tracker",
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

Reblet is a free platform for students and new grads in tech. It has a community feed where students share experiences and questions, a job board with reviewed software engineering roles in the US, Canada and remote, and Notes, a page-based writing space that works a lot like Notion.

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
    seoTitle: "Placement Prep Templates: DSA Plan, Application Tracker and Offer Comparison",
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
        a: "Reblet's job board lists reviewed software engineering roles in the US and Canada plus remote roles. Some remote roles are open to candidates in India, so check the location rules on each posting. The notes, feed and profile tools work for everyone, wherever you are.",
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
- [Reblet's job board](/jobs), which lists reviewed software engineering roles in the US and Canada plus remote roles, including [internships](/jobs/internships) and [new grad roles](/jobs/new-grad). Check each remote posting's location rules before applying.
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
    description:
      "Most students apply too late. Here's when US internships, Canadian co-op terms, quant firms and new grad roles actually open, and what to do each month.",
    date: "2026-11-08",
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
    title: "New Grad Software Engineer Salary Guide 2027",
    description:
      "A breakdown of what new grad software engineers actually make in 2027 - base, stock, bonus, and the stuff nobody tells you about negotiation.",
    date: "2026-10-28",
    readTime: "6 min read",
    content: `Everyone asks "what's the TC?" but nobody gives you a straight answer. So here's a real breakdown of what new grads are making at the big companies in 2027, based on what people are reporting on Levels.fyi and Blind.

## The numbers

These are total comp figures - base + stock + bonus, annualized. Your actual offer will depend on team, location, and how well you negotiate.

| Company | Base Salary | Stock/yr | Bonus | Total Comp |
|---------|-----------|---------|-------|-----------|
| Google (L3) | $125K | $40K | $15K | $180K |
| Meta (E3) | $120K | $50K | $15K | $185K |
| Amazon (SDE1) | $128K | $20K | $25K | $173K |
| Microsoft (59) | $115K | $25K | $0 | $140K |
| Apple (ICT2) | $125K | $30K | $15K | $170K |
| Stripe | $130K | $40K | $10K | $180K |

A few notes: Amazon's stock vesting is backloaded (5/15/40/40), so Year 1 TC is lower than what's shown here. Microsoft doesn't do signing bonuses at the 59 level anymore. Meta's stock has been volatile, so that $50K/yr number swings a lot.

## What actually affects your offer

**Where you work** - A Google offer in Mountain View is going to be 15–30% higher than the same role in Raleigh. But SF rent is $3K+ for a studio, so do the math before you get excited about a Bay Area number.

**Big company vs. startup** - Big tech comp is predictable. You know what you're getting. Startups might offer $100K base with a chunk of equity that could be worth a lot or literally nothing. Depends on your risk tolerance.

**Whether you negotiate** - Most new grads just accept the first number. Don't do that. You don't need to be aggressive about it - just having another offer and saying so is usually enough to bump your stock grant or get a signing bonus.

## Getting a better offer

1. **Have competing offers** - This is by far the most effective thing. Two offers from similar companies and suddenly both of them want to pay you more.
2. **Check Levels.fyi** - Know what the band is for your role before you talk numbers.
3. **Ask for stock or a signing bonus** - Base salary bands are usually rigid. Stock and signing bonuses are where there's room.
4. **Look at the full picture** - $140K at Microsoft with low cost of living in Seattle might leave you with more money than $185K at Meta in Menlo Park.

We list full-time SWE roles on the [new grad jobs page](/jobs/new-grad) - worth bookmarking if you're still looking.`,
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
