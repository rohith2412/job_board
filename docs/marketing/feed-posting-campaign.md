# Prep in Public: getting more people to post on the Reblet feed

Goal: more students posting on reblet.com/feed, not just reading. Audience: engineering students and freshers in India (placements, off-campus, internships), plus students applying to US and Canada internships.

The idea: give people **one easy thing to post each day**, tied to a feed topic that already exists, and remind them where they already are (LinkedIn, WhatsApp and Telegram placement groups, email).

## The weekly rhythm

| Day | Theme | Feed topic | What to post |
| --- | --- | --- | --- |
| Monday | OA Monday | OA | An online assessment you took: company, platform, number of problems, topics |
| Tuesday | Resource Tuesday | Resources | One resource that actually helped: a sheet, playlist, notes page, blog post |
| Wednesday | Ask Anything Wednesday | Question | A question you're stuck on: prep, applications, choosing offers |
| Thursday | Interview Thursday | Interview | An interview experience, round by round |
| Friday | Win Friday | Win | Any win, however small |

Offers, rejections and resume reviews are welcome any day (Offer, Rejection and Resume topics).

Use the same five themes everywhere: LinkedIn, groups, email, and the daily prompt at the top of the feed if we build it.

## 1. LinkedIn (autopilot "about" posts)

Written in the autopilot's style: one or two plain sentences, under 200 characters, no emoji, hashtags or exclamation marks. Each gets an automatic headline card. To use them, append these to the end of `ABOUT_POSTS` in `src/lib/promo-about.ts`. They must go at the end: posted ones are tracked by their position in the list.

| # | Headline (on the card) | Text | Link |
| --- | --- | --- | --- |
| 1 | Five things to post this week | Monday an OA you took, Tuesday a resource, Wednesday a question, Thursday an interview experience, Friday a win. All on the Reblet feed. | /feed |
| 2 | Took an OA today? | Post the questions you remember on the Reblet feed. The next person taking that OA gets a head start, and you get help with the ones you couldn't solve. | /feed |
| 3 | Your interview is their cheat sheet | Write down what you were asked, round by round, and post it on Reblet. It helps the next batch more than any course. | /feed |
| 4 | Rejected? Post about it | Rejections are part of placement season, not the end of it. Share what happened on Reblet and people who've been there reply with what helped them. | /feed |
| 5 | Every Friday, share one win | First hard problem solved, an OA cleared, a reply from a recruiter. Post it on the Reblet feed on Friday. Small wins count. | /feed |
| 6 | Found a resource that helped? | A playlist, a DSA sheet, a post that finally made DP click. Share it on the Reblet feed so your batch finds it too. | /feed |
| 7 | Ask before the round, not after | Not sure what a round looks like? Ask on the Reblet feed. Students and working engineers answer, and if nobody does, an assistant replies. | /feed |
| 8 | Got the offer? Tell your juniors | Post your offer on Reblet: the role, the rounds and what you prepared. It shows the next batch the path is real. | /feed |
| 9 | Prep in public | Post what you're preparing this week on the Reblet feed. Writing it down keeps you consistent, and people preparing for the same companies find you. | /feed |
| 10 | Share your prep page with your batch | Made a good prep page in Reblet Notes? Post the link on the Reblet feed so others preparing for the same rounds can use it. | /feed |

## 2. WhatsApp and Telegram placement groups

Short, plain, one link. Send to college placement groups, coding club groups and off-campus job groups you're already part of. Don't spam groups you're not in.

**Version A (asking for OA and interview posts)**

> If you've taken an OA or interview recently, campus or off-campus, please post the questions and rounds on Reblet: reblet.com/feed
> It's a free student community where people share OA questions, interview experiences and offers, and you can ask anything before your own round. Takes two minutes.

**Version B (for juniors)**

> Placement prep tip: before any OA or interview, search the company on reblet.com/feed. Seniors post the questions and rounds they got. If it's not there, ask, and post yours after so the next person has it.

**Version C (weekly reminder, Friday)**

> Win Friday: cleared an OA, got a shortlist, solved your first hard DP problem? Post it on reblet.com/feed. Small wins count.

## 3. Email to existing Reblet users

Send once a week at most. Subject lines to test:

- "Took an OA or interview recently? Share it in 2 minutes"
- "The questions your seniors got (and yours)"
- "This week's Win Friday"

**Body**

> Hi {first name},
>
> Placement season runs on shared experience. If you've taken an OA or interview recently, post the questions and rounds on the Reblet feed. It takes two minutes and helps everyone preparing for the same company.
>
> Not there yet? Ask your question instead. Students and working engineers answer.
>
> [Post on the feed](https://www.reblet.com/feed)
>
> This week's themes: OA Monday, Resource Tuesday, Ask Anything Wednesday, Interview Thursday, Win Friday.

## 4. Campus reps (once the above is running)

Pick 5 to 10 active posters from different colleges. Ask each to:

- Post their own OA and interview experiences.
- Share the weekly theme in their college groups.
- Welcome and reply to first-time posters from their college.

In return: a Featured profile on Reblet, a shout-out from the Reblet LinkedIn account, and a reference for their resume. Keep it simple and honest; no paid posting.

## 5. Make posting easy when they arrive

Marketing brings people to the feed; the composer decides whether they post. Two product changes make every message above work better:

- **Fill-in-the-blank starters** in the composer for OA, Interview, Offer, Rejection, Resource and Question, which pre-fill an outline and set the topic.
- **A daily prompt** at the top of the feed that matches the day's theme (OA Monday, Win Friday and so on).

## 6. What to measure (weekly)

- Posts per day, and the share by first-time posters.
- Posts per topic, to see which themes work.
- Share of first posts that get a reply within 24 hours (the biggest predictor of a second post).
- Sign-ups from LinkedIn and group links (use the admin analytics and link referrers).

## Ground rules

- Only claim features that exist. No invented numbers ("10,000 students") until the user count supports them.
- Don't post fake experiences or post as fake students. Seed the feed with real experiences from the team, reps and friends, under their own names.
- Follow each group's and community's rules on promotion.
