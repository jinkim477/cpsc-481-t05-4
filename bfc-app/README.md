# Baking for a Cause – HTML/CSS prototype

Plain HTML, CSS and a little JavaScript for the **Guest User**, **Club Member** and **Club Executive** screens of the BfC Figma file. No build step, no dependencies: open `index.html` (screen list) or `login.html` (the real first screen) in a browser, or serve the folder with any static server.

```
index.html            list of every screen
*.html                one file per screen (login, announcements, recipes, forums, ...)
css/styles.css        the single stylesheet; design tokens are the CSS variables at the top
js/icons.js           inline Lucide icons shared by every page
js/recipes-data.js    the club's built-in recipes (24+): add or edit recipes here
js/app.js             app core: storage, recipe/save/like/sign-up stores, toasts, notifications,
                      menus, dropdowns, search + filters (Clear filters), delete confirmation,
                      full-screen photo viewer, return pages, page transitions
js/forms.js           Share / Edit Recipe flow, recipe pages (recipe.html?id=…), your recipes on Recipes
js/forums.js          threads, discussions (answers, replies, votes, answered), Ask / Edit / Delete a question
js/saved.js           Saved Recipes page
js/membership.js      sign-in form, profile + registration status, membership, event + job-application flows
js/posts.js           club executive: ADMIN badge, Executive menu, Create Post flow, posts on Announcements
                      (pin / unpin / delete) and Club Events on Registration
assets/fonts          Lora and Inter, self-hosted (no network needed)
assets/photos         photos exported from Figma; assets/photos/recipes/ holds illustrated recipe photos
```

## How the screens behave
- Each page is a 390 × 844 phone frame, centred on desktop. At 430 px wide or less it fills the screen and the fake status bar is hidden.
- Figma's clicked, filled, error and success states are live behaviour, not separate pages: validation notes, the difficulty dropdown, chip selection, add/remove/drag-to-reorder ingredients and steps, photo upload, payment method selection, likes and saves, filters, and so on.
- Deleting anything you posted (recipe, question, answer, reply) asks first. After you confirm, the dialog stays open with an 8-second countdown: Undo restores it, Done closes the dialog straight away.
- Tap any recipe photo to view it full screen; swipe, drag or use the arrows (or arrow keys) to move between photos.
- **Club executive:** on the login screen choose “Sign in” and use `clubexec@ucalgary.ca` / `BfC123` (any other email or password shows “Incorrect login”). Executives get an ADMIN badge, an Executive Menu with “Create post” (Event or Update: basics, event details, photos, caption & Instagram, preview, published), post drafts ("Save draft" at any step of Create Post, or when leaving with unsaved work; drafts are listed only for the executive at the top of Announcements and under Drafts in the Executive Menu, where they can be continued from the step they were saved at or deleted; posting a draft removes it), Pin/Unpin and Delete on every announcement, and Delete on every recipe, forum discussion, answer, reply and club event. Deletes use the same confirm + Undo countdown as everywhere else. Sign out from the profile. This is a prototype: the account is checked in the browser, and “Post to Instagram” is simulated.
- **Club member:** join from Registration → Club Membership (details, a password of at least 8 characters, then payment). Joining signs you in, and what you saved as a guest on this device (saved recipes, registrations, likes, notifications) moves to your account. Recipes, questions, answers and replies keep the author they were posted as, so a guest's recipe stays "By Guest". Members don't see the "stored on this device only" warnings. Their name, email and dietary info are saved, so event registrations come pre-filled (they can still change anything). Card details are not saved: only the payment method and the card's last four digits are kept, so a paid event pre-selects the method and the member enters their card. The profile shows these saved details and a Sign out button. Sign back in from the login screen with your UCalgary email and password. Each account (every member, and the club executive) keeps its own saved recipes, registrations, likes and notifications, separate from the guest's and from other accounts on the same device.
- Guests can do everything a real user can: share, edit and delete recipes; save and like recipes and posts; ask, edit and delete questions; answer, reply and vote in discussions; register for events and apply for jobs. All of it persists and shows up across pages, in the notifications panel and on the profile ("Your activity").
- Guest data is stored on this device only (`localStorage`; if the browser blocks that, `sessionStorage`, then the tab itself). Guests are told so when they save a recipe or complete a registration/application, with a link to sign up. Nothing is sent anywhere. Card details are checked in the page. Only the last four digits are kept, for the confirmation screen and the member's profile. This is a prototype, so member passwords are stored in plain text in the browser. A real app would keep them on a server.
- Pages fade in, lists rise in, menus and popups grow from their buttons, toasts slide up, and buttons respond to presses. Everything respects the system "reduce motion" setting.
- To start over, clear this site's data in the browser.

## Known differences from Figma
- Icons are [Lucide](https://lucide.dev) (inlined SVG), a close match for the icons in the design.
- Most built-in recipes use simple illustrations (`assets/photos/recipes/`) instead of photos. Drop real photos in with the same names, or change `photos` in `js/recipes-data.js`.
- Photos were exported at 1x, so they look a little soft on high-density screens. Replace the files in `assets/photos/` with full-size originals from Figma (same file names) for crisp images.
- Comments on announcements show "Under development!" (out of scope). The Event Registration confirmation screen was not in the frames we read, so it follows the membership confirmation.
- The on-screen keyboard frames were not rebuilt (real devices bring their own keyboard).
- "Club Member Screens" and "Club Executive Screens" pages were empty in Figma and are not included.
- The header and bottom navigation are repeated in each page's HTML, so changing them means editing every page.
