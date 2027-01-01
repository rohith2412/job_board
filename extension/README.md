# Reblet's Chrome extension

Press Apply on Reblet jobs: each company's page opens, and its form is opened and filled in with your saved details and
resume. The list (`apply.html`) shows every one with its answers. "Apply to all" sends the ones that are complete.
Nothing is sent before a press.

"Start applying", in the box on Reblet's job lists, does it all: it goes through the list, and sends each complete form by
itself until it reaches the number chosen. Jobs with questions left stay open for the person.

To try it: open `chrome://extensions`, turn on Developer mode, press "Load unpacked" and choose this folder. After a
change, press the reload arrow there.

- `start.js`: the box on Reblet's job lists.
- `background.js`: goes through the jobs after "Start applying". Also follows the tabs opened by Reblet's Apply button, keeps the list, and sends on "Apply to all".
- `apply.html`, `apply.js`: the list.
- Answers a person gives on one form are kept (`memory` in the browser's storage) and used when the same question comes up again. Nothing is guessed: what neither those nor their details settle is left to them.
- `read-file.js`, `resume.js`: read the details from a resume, in the browser. `vendor/` is Mozilla's pdf.js, unchanged.
- `details.html`, `details.js`: where people upload it and check the details. They stay in the browser (`chrome.storage.local`).
- `match.js`: which detail a field asks for. When unsure, none. Tested by `match.test.ts`.
- `fill.js`: finds the form, fills it in, and reads back its answers and the required questions left.
- `theme.js`: Reblet's look for all of it, light and dark. `fonts/` is Anaheim, the site's font.
- `panel.js`: runs on the company's page, and shows the small box there.

It asks for access to all sites because companies' application pages are on thousands of addresses.
