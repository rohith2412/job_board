# Reblet's Chrome extension

Press Apply on a Reblet job: the company's page opens with a small Reblet box that opens the application form and fills
it in with your saved details and resume. It never presses Submit.

To try it: open `chrome://extensions`, turn on Developer mode, press "Load unpacked" and choose this folder. After a
change, press the reload arrow there.

- `background.js`: follows the tabs opened by Reblet's Apply button, and adds the box to those only.
- `details.html`, `details.js`: where people save their details. They stay in the browser (`chrome.storage.local`).
- `match.js`: which detail a field asks for. When unsure, none. Tested by `match.test.ts`.
- `fill.js`: finds the form, fills it in, and lists the required questions left.
- `panel.js`: the box.

It asks for access to all sites because companies' application pages are on thousands of addresses.
