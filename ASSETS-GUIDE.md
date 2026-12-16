# ASSETS GUIDE — REAL BOXING

*Generated from `js/config.js` (13 slots). Re-run `node tools/make-assets-guide.js` after changing the asset registry.*

## Swapping a photo or video — four steps

1. **Name it.** Export the file with the exact name from the tables below, for example `waleed-portrait.jpg`. Capital letters and the picture format do not matter (`Waleed-Portrait.PNG` is found too). Videos must be `.mp4` (`.webm` also works).
2. **Put it in the right folder.** Photographs go in `images/`. Videos go in `videos/`.
3. **Run `node tools/sync-assets.js`.** It checks every file (format, weight, size, shape), lists what is still missing, and tells the live site which files exist.
4. **Upload the site again.** The real file replaces its placeholder line. No code changes.

While you preview on your own computer (`localhost`, or a file opened from disk) the site finds new files by itself, so you see them straight away. Step 3 is what makes them appear on the **live** site, and it keeps the browser console free of "file not found" messages. If the site is built from Git, set the build command to `node tools/sync-assets.js` and step 3 happens automatically.

## Rules of thumb

- Layouts are fixed to the **ratio** shown. A photo with a different shape is cropped to fill the frame (`object-fit: cover`), so keep faces and hands away from the edges.
- Recommended sizes are minimums. Export photos as JPG (quality 80–85) and keep each under about 400 KB; the sync tool warns above 600 KB. The hero video should be under about 8 MB (the tool warns above 12 MB).
- **Essential** means the page looks unfinished without it. **Optional** means the layout works without it, but the real file improves the page.
- Only use photographs and footage that REAL BOXING owns or has written permission to publish. Fighter, client and testimonial media need that person's approval.
- No stock, AI-generated or internet images are used anywhere on this site. The only artwork is the client's own logo.
- A slot with no file simply keeps its quiet frame and one-line note. Nothing breaks.

**Totals:** 13 slots — 6 essential, 7 optional; 3 of them videos.

## Main page

| Filename | Section | Required content | Orientation | Ratio | Recommended size | Duration | Priority |
|---|---|---|---|---|---|---|---|
| `videos/real-boxing-training.mp4` | Hero (top of the page) | Cinematic landscape video of REAL BOXING training — Waleed with a fighter, padwork, heavy bag, gym atmosphere. | Landscape | 16:9 | 1920×1080px (MP4 / H.264, under 8 MB, no audio needed) | 10–20 seconds (loops) | **Essential** |
| `images/real-boxing-hero.jpg` | Hero (photo instead of video) | Cinematic hero photograph of training — only used if there is no hero video. | Landscape | 16:9 | 2400×1350px | — | Optional |
| `images/waleed-portrait.jpg` | About Waleed | Professional portrait of Waleed in the gym — confident, authentic, dark cinematic light. | Portrait | 4:5 | 1600×2000px | — | **Essential** |
| `images/fighter-01.jpg` | Fighter 01 (card and pop-up) | Fighter portrait or action photo. | Portrait | 4:5 | 1200×1500px | — | **Essential** |
| `images/fighter-02.jpg` | Fighter 02 (card and pop-up) | Fighter portrait or action photo. | Portrait | 4:5 | 1200×1500px | — | **Essential** |
| `images/fighter-03.jpg` | Fighter 03 (card and pop-up) | Fighter portrait or action photo. | Portrait | 4:5 | 1200×1500px | — | **Essential** |
| `images/coaching.jpg` | Coaching | Waleed coaching a client — padwork or technique work, close and natural. | Portrait | 4:5 | 1400×1750px | — | **Essential** |
| `images/boxing-gallery-01.jpg` | Gallery — item 01 | Landscape training photo. | Landscape | 3:2 | 1800×1200px | — | Optional |
| `images/boxing-gallery-02.jpg` | Gallery — item 02 | Portrait training photo. | Portrait | 4:5 | 1200×1500px | — | Optional |
| `videos/boxing-gallery-video-01.mp4` | Gallery — item 03 | Short training clip. | Landscape | 16:9 | 1280×720px (MP4 / H.264, under 6 MB) | 5–15 seconds | Optional |
| `images/boxing-gallery-04.jpg` | Gallery — item 04 | Portrait training photo. | Portrait | 4:5 | 1200×1500px | — | Optional |
| `images/boxing-gallery-05.jpg` | Gallery — item 05 | Landscape training photo. | Landscape | 3:2 | 1800×1200px | — | Optional |
| `videos/boxing-gallery-video-02.mp4` | Gallery — item 06 | Short training clip. | Landscape | 16:9 | 1280×720px (MP4 / H.264, under 6 MB) | 5–15 seconds | Optional |

## Logo and icon files

Already in `images/` (the client's logo): `logo.png`, `logo-192.png`, `logo-96.png`, `favicon-64.png`, `apple-touch-icon.png`, `og-default.jpg`. The sync tool ignores them. See README, "The logo".
