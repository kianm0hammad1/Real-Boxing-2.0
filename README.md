# REAL BOXING — website

Black and gold website for **REAL BOXING, Dubai** (Coach Waleed). Two pages, plain HTML, CSS and JavaScript: no build step, no framework, and no third-party scripts unless you switch analytics on.

| Page | What is on it |
|---|---|
| `index.html` — the main page | One smooth page that tells the whole story: top video, Waleed, the fighters (tap one to open a pop-up), coaching, clients, gallery, closing call to action |
| `contact.html` — Book a Session | Packages and prices, how booking works, the enquiry form, contact details and map |

`privacy.html` and `terms.html` (footer links only) and `404.html` complete the site.

Until the client supplies the real thing, every photo, video and piece of text shows a quiet frame or a short grey hint saying what goes there. Nothing is made up.

**When the client sends material, the whole job is three steps:**

1. **Photos and videos:** rename the file to the name in `ASSETS-GUIDE.md`, put it in `images/` or `videos/`, then run `node tools/sync-assets.js`.
2. **Text:** type it into `js/config.js` between the quotes (the big headlines are in `index.html` and `contact.html`).
3. **Check it** on your computer, then upload.

```
index.html  contact.html  privacy.html  terms.html  404.html
robots.txt  sitemap.xml  _headers  _redirects

js/config.js        ALL text, prices, fighters, reviews, contact details and the photo/video list
js/assets-live.js   list of the photos/videos that exist (written by tools/sync-assets.js; never edit by hand)
js/site.js          the code (header, menu, pop-ups, gallery, form). Normally never edited.
css/styles.css      the design. Colours and spacing are the variables at the top.
images/  videos/    the client's photos and videos go here
fonts/              Bebas Neue + Inter, self-hosted
tools/              three small helper scripts (section 6)
ASSETS-GUIDE.md     every photo/video slot: exact file name, shape, size
CONTENT-GUIDE.md    checklist of what to ask the client for
```

**Preview on your computer:** `cd real-boxing && python3 -m http.server 8000`, then open `http://localhost:8000`. Opening `index.html` straight from the folder works too.

---

## 1. Replacing photos and videos

There is no code to edit. **A file with the right name, in the right folder, replaces its placeholder.** There are only 13 slots: 6 essential, 7 optional.

1. **Find the slot.** Open `ASSETS-GUIDE.md`. Each slot lists its exact **file name**, where it sits, its shape, the size to export at and, for videos, the length.
2. **Rename the client's file** to that exact name (for example `waleed-portrait.jpg`). Capital letters and the picture format do not matter, so `Waleed-Portrait.PNG` is found too. Videos must be `.mp4` (or `.webm`).
3. **Put photos in `images/` and videos in `videos/`.**
4. **Run `node tools/sync-assets.js`.** It matches your files to the slots, checks each one, prints what is still missing, and tells the live site which files exist.
5. **Upload the site again** (section 4). The placeholder is gone and the real file is showing.

| Client gives you | Rename to | Put in |
|---|---|---|
| Gym clip for the top of the main page | `real-boxing-training.mp4` | `videos/` |
| Portrait of Waleed (About section) | `waleed-portrait.jpg` | `images/` |
| Fighter photos (card and pop-up) | `fighter-01.jpg`, `fighter-02.jpg`, `fighter-03.jpg` | `images/` |
| Photo of Waleed coaching (Coaching section) | `coaching.jpg` | `images/` |
| Gallery photos | `boxing-gallery-01.jpg`, `-02`, `-04`, `-05` | `images/` |
| Gallery clips | `boxing-gallery-video-01.mp4`, `-02` | `videos/` |
| A wide photo instead of the hero video (optional) | `real-boxing-hero.jpg` | `images/` |

**What the sync tool tells you.** For example *"3 of 13 slots filled · essential 3 of 6"*, then the essential files still missing. It also warns when a file is the wrong format (`.heic`, `.mov`), far too large (photos over 600 KB, videos over 12 MB), lower resolution than the slot needs, the wrong shape, a video in the images folder (or the reverse), or has a name it does not recognise (it suggests the nearest slot). `--all` also lists empty optional slots; `--dry` prints the report without writing anything.

**Step 4 is the one people forget.** On your own computer the site finds new files by itself, so the preview looks right. The **live** site only asks for files listed in `js/assets-live.js`, which keeps the browser console free of "file not found" noise and makes the site faster.

Rules of thumb:

- **Shape.** Each slot has a fixed shape (for example 4:5 portrait or 16:9 landscape). A photo in another shape is cropped to fit, so keep faces and hands away from the edges.
- **Weight.** Photos as JPG at quality 80–85, each under about 400 KB (resize first; phone photos are far too big). Hero video as MP4 (H.264), under about 8 MB, 10–20 seconds, no audio needed. Videos never autoplay with sound.
- **Don't have a photo?** Leave it out. That slot keeps its quiet frame and nothing breaks.
- Only use photographs and footage the client owns or has permission to publish, especially fighters and clients.

**If a photo does not appear on the live site**, check in this order: the name matches `ASSETS-GUIDE.md`; it is in the right folder; `node tools/sync-assets.js` was run and the site re-uploaded; the browser was hard-refreshed (Ctrl/Cmd + Shift + R). To test whether the file itself loads, add `?assets=all` to the address (`https://realboxing.club/?assets=all`): the page then tries every file name, listed or not.

### The logo
The logo is used as supplied: never recoloured, stretched or redrawn. The files in `images/`: `logo.png` (master, 592 × 592), `logo-192.png` (footer), `logo-96.png` (header), `favicon-64.png`, `apple-touch-icon.png` (180 × 180) and `og-default.jpg` (1200 × 630, the picture shown when a link is shared on WhatsApp or Instagram). The master is fairly small, so **ask the client for the original logo** (a vector, or a transparent PNG at 1500 px or more) and, to switch to it, export the same six files at the same names and sizes.

---

## 2. Replacing text

Open **`js/config.js`** in any text editor. A value that is empty (`''`) shows a short grey hint on the site; **type the real text between the quotes and the hint disappears.** Keep the quotes and the comma at the end of the line. An apostrophe inside the text must be written as `’` (curly) or with a backslash first (`Waleed\'s`). For long text use backticks instead of quotes: apostrophes then need no care, and a blank line starts a new paragraph.

After saving, refresh the browser. If something goes wrong the usual cause is a missing quote or comma; the browser console (F12) names the line.

| What | Where |
|---|---|
| WhatsApp, email, phone, address, map, hours | `js/config.js` → `contact` |
| Instagram, form service, analytics | `social`, `form`, `analytics` |
| Waleed (name, bio, three quick facts) | `coach` |
| Fighters (shown on the card and in the pop-up) | `fighters` |
| The four coaching lines | `services` |
| Packages and prices (Book a Session page) | `packages` |
| The three booking steps | `process` |
| Client reviews | `testimonials` |
| Gallery slots | the `gallery` list near the top of `config.js` |
| Menu links | `nav` |
| Big headlines and short intros on both pages | `index.html` and `contact.html`: search for the words and change them |
| Footer line "Real Boxing. Real Coaching." | `js/site.js` (search for the words) |
| Privacy Policy and Terms | `privacy.html` and `terms.html` |

### Contact details (footer, Book a Session page, every WhatsApp button)
```js
contact: {
  whatsappNumber: '971501234567',     // digits only, country code first, no + or spaces
  email: 'info@example.com',
  phoneDisplay: '+971 50 123 4567',   // how the number is shown
  location: {
    venueName: 'Gym name',
    streetAddress: 'Street, area',
    mapEmbedUrl: 'https://www.google.com/maps/embed?pb=...',
    mapLink: 'https://maps.app.goo.gl/...'
  },
  openingHours: 'Days and times',     // optional
}
```
- **WhatsApp.** Once the number is in, every "WhatsApp us" button opens WhatsApp with a ready-written message. Until then those buttons take visitors to the enquiry form instead. The number is never guessed or invented.
- **Map.** On Google Maps search the gym, then Share → *Embed a map* → copy only the link inside `src="…"` into `mapEmbedUrl`. `mapLink` is the normal share link and adds an "Open in Google Maps" line. Each detail appears on the Book a Session page and in the footer as soon as it is filled.
- The two Instagram accounts are already set under `social`.

### Waleed
```js
coach: {
  name: 'Waleed',
  fullName: 'Waleed Surname',        // optional, shown under the big name
  bio: `First paragraph.

Second paragraph.`,
  facts: [
    { label: 'Experience', value: 'Years of coaching' },
    { label: 'Background', value: 'His boxing background' },
    { label: 'Qualifications', value: 'Certifications he holds' }
  ]
}
```
Only enter qualifications, titles and results Waleed has confirmed.

### Fighters
Each fighter is one block. Fill it in **and set `permissionConfirmed: true`**. Until that flag is true the fighter's details stay hidden, so nothing is published without their approval.
```js
{ id: 'fighter-01', assetKey: 'fighter-01',
  name: 'Full name', category: 'Professional', division: 'Welterweight', record: '10-2-1',
  bio: 'A short introduction.', highlights: ['Title or result', 'Another'],
  social: 'https://www.instagram.com/…', permissionConfirmed: true }
```
Tapping a fighter opens a pop-up with these details (with previous/next arrows). Only enter records you have been given. The photo is `fighter-01.jpg`.

**A fourth fighter:** in `config.js` change `[1, 2, 3].map` under `fighters:` to `[1, 2, 3, 4].map`, and in the fighter-photo loop near the top change `i <= 3` to `i <= 4`, then run `node tools/make-assets-guide.js`. The row swipes sideways on phones and shows every fighter on desktop.

### Coaching lines, packages and prices
```js
services: [ { id: 'private', title: 'Private Boxing Coaching', short: 'One-to-one coaching built around you.' }, … ]
packages: [ { id: 'single', name: 'Single Session', price: 'AED 000', note: '60 minutes' }, … ]
```
- `price` is shown exactly as typed, so write the currency yourself. `note` is an optional small line under the name (length, availability). The last package, Competitive Development, has `onEnquiry: true`: it reads "On enquiry" while `price` is empty and shows the price once one is typed.
- Delete a whole `{ … },` line to remove a package. Choosing a package on the Book a Session page fills it into the enquiry form.
- `process` holds the three booking steps.

### Reviews
Real, approved reviews only. Without `permissionConfirmed: true` the grey placeholder stays.
```js
{ id: 't-01', name: 'Client name', trainingType: 'Private coaching', text: 'Their review.', permissionConfirmed: true }
```
To show more than three, add more `{ … }` entries (or change `[1, 2, 3].map`); the row swipes sideways.

### Gallery
The `gallery` list near the top of `config.js` has six slots. Add a line such as `['l', 'Hint text.']`: `'l'` is a landscape photo, `'p'` a portrait photo, `'v'` a short video. Photos are then named `boxing-gallery-07.jpg` and so on. Run `node tools/make-assets-guide.js` afterwards.

### Legal pages
`privacy.html` and `terms.html` are short drafts with grey hints where the client's own details go (business name, providers, payment and cancellation terms, waiver, governing law). **The client's lawyer should supply or approve the final wording before launch.**

### Colours and fonts
The top of `css/styles.css` holds the palette: `--gold #c9a04a`, `--gold-hi #dcc183`, `--gold-lo #8f7030`, `--champagne #cdbb94`, `--text #f4f1ea`, `--bg #090909`, `--card #151514`, `--line #2a2825`. Change them there and the whole site follows. Fonts are Bebas Neue (headings) and Inter (text), self-hosted in `fonts/` under their open licences.

---

## 3. Enquiry form
The form checks the fields in the browser, but **it does not send anything until it is connected**. Until then it tells the visitor plainly that nothing was sent and offers WhatsApp or email, so no enquiry is silently lost. Nothing says "confirmed": an enquiry is not a booking.

1. Create a form on **Formspree** (or **Basin**) and copy its address, for Formspree `https://formspree.io/f/xxxxxxx`.
2. Paste it into `config.js`: `form: { endpoint: 'https://formspree.io/f/xxxxxxx' },`
3. Switch on the service's spam protection and email notifications, then send yourself a test enquiry.

No private key ever goes in this site's code. The form address is public by design.

## 4. Updating the live site (Cloudflare Pages)

The site already lives at **https://realboxing.club**, and the web address is already set in every page, so there is nothing to change there.

1. Add the photos, videos and text, run `node tools/sync-assets.js`, and look at both pages on your computer.
2. **Cloudflare dashboard → Workers & Pages → your project → Create deployment** (direct upload) and upload the folder. (Dashboard labels change from time to time; follow the current ones.) Each upload is a complete snapshot, so the old pages (About, Fighters, Clients, Coaching) disappear by themselves. If the site is deployed from Git instead, replace the files, commit and push; set the build command to `node tools/sync-assets.js` and step 1's sync happens on every deploy.
3. Hard-refresh the live site (Ctrl/Cmd + Shift + R) and check the main page and Book a Session on a phone.

Notes:

- **Old links keep working.** `_redirects` sends `/about`, `/fighters`, `/coaching`, `/clients` (and their `.html` forms) to the matching part of the main page, so nothing in Google or on Instagram leads to an error.
- **Page addresses.** Cloudflare shows `/contact`, not `/contact.html`, and redirects the second to the first. The search-engine files already use the first form.
- **Changing the address later** (for example to `www`): `node tools/set-domain.js https://www.realboxing.club`. It finds the current address and swaps it everywhere.
- **Before launch:** fill the contact details (section 2), connect the form (section 3), have the legal pages approved.
- **Google Search Console:** add the site, verify it and submit `https://realboxing.club/sitemap.xml`. Claim a **Google Business Profile** too; it matters most for "boxing coach Dubai".
- **Analytics** (off by default), in `config.js`: privacy-friendly `analytics: { provider: 'plausible', plausibleDomain: 'realboxing.club' }`, or Google Analytics `analytics: { provider: 'ga4', id: 'G-XXXXXXXXXX' }` (this shows a cookie notice automatically; nothing loads until the visitor accepts).
- **Other hosts.** Netlify and GitHub Pages also work (upload the folder). Cloudflare and Netlify read `_headers` and `_redirects`; other hosts ignore them and the site works the same. `robots.txt` keeps search engines out of `tools/`; that folder can be deleted before upload unless the host builds from Git.

## 5. What changed from the first version

- **Five pages became two.** About, Our Fighters, Our Clients and Coaching are now sections of one flowing main page. Pricing moved to Book a Session, together with the form and contact details.
- **Fighters open in a pop-up** on the main page instead of separate profile pages.
- **Phone first.** The header slides away as you scroll down and returns when you scroll up; the menu opens full screen; fighters, clients and gallery swipe sideways; pop-ups fill the screen.
- **Far less to supply.** 13 photo/video slots instead of 56, and a shorter text list.
- **Same look.** Same black and gold colours, same fonts, same logo.

How it behaves: gentle reveals as sections scroll into view (none for visitors who set "reduce motion"), videos never autoplay with sound, one `h1` per page, labelled landmarks, skip link, visible keyboard focus, form errors announced to screen readers, contrast checked against WCAG AA. No stock, AI-generated or internet images appear anywhere; the only artwork is the client's logo.

### Checked before delivery

On a test copy with sample content, in Chromium at phone, tablet and desktop sizes: Lighthouse 100 for performance, accessibility, best practices and SEO on the main page, Book a Session and both legal pages (phone and desktop; the 404 page scores lower on SEO only because it is deliberately hidden from search); no automated accessibility violations; no layout shift while loading; no console errors; pop-ups, menu, swiping, the form and the WhatsApp fallback all exercised. The photo and video swap, `sync-assets.js` and `set-domain.js` were tested end to end on a copy.

Two honest limits: Safari and Firefox were not available for testing here (the code avoids features older Safari lacks, but look once on a real iPhone), and Lighthouse numbers on the live site will move with the size of the photos and videos you add, so keep to the weights in section 1.

## 6. Helper scripts (need Node.js)

| Command | Does |
|---|---|
| `node tools/sync-assets.js` | Matches photos/videos to their slots, checks them, writes `js/assets-live.js`, lists what is missing (`--all` lists optional slots, `--dry` writes nothing) |
| `node tools/make-assets-guide.js` | Rebuilds `ASSETS-GUIDE.md` after the slot list in `config.js` changes |
| `node tools/set-domain.js https://domain` | Changes the live web address in every page, the sitemap and the config |

Built for current phone and desktop browsers with no frameworks and no build step.
