#!/usr/bin/env node
/* Regenerates ASSETS-GUIDE.md from js/config.js.  Usage: node tools/make-assets-guide.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/config.js'), 'utf8'), ctx);
const A = ctx.window.RB_CONFIG.assets;
const rows = Object.keys(A).map((k) => Object.assign({ key: k }, A[k]));
const order = ['Main page'];
const pages = Array.from(new Set(rows.map((r) => r.page))).sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
const ess = rows.filter((r) => r.essential).length;

let md = `# ASSETS GUIDE — REAL BOXING\n\n*Generated from \`js/config.js\` (${rows.length} slots). Re-run \`node tools/make-assets-guide.js\` after changing the asset registry.*\n\n` +
`## Swapping a photo or video — four steps\n\n` +
`1. **Name it.** Export the file with the exact name from the tables below, for example \`waleed-portrait.jpg\`. Capital letters and the picture format do not matter (\`Waleed-Portrait.PNG\` is found too). Videos must be \`.mp4\` (\`.webm\` also works).\n` +
`2. **Put it in the right folder.** Photographs go in \`images/\`. Videos go in \`videos/\`.\n` +
`3. **Run \`node tools/sync-assets.js\`.** It checks every file (format, weight, size, shape), lists what is still missing, and tells the live site which files exist.\n` +
`4. **Upload the site again.** The real file replaces its placeholder line. No code changes.\n\n` +
`While you preview on your own computer (\`localhost\`, or a file opened from disk) the site finds new files by itself, so you see them straight away. Step 3 is what makes them appear on the **live** site, and it keeps the browser console free of "file not found" messages. If the site is built from Git, set the build command to \`node tools/sync-assets.js\` and step 3 happens automatically.\n\n` +
`## Rules of thumb\n\n` +
`- Layouts are fixed to the **ratio** shown. A photo with a different shape is cropped to fill the frame (\`object-fit: cover\`), so keep faces and hands away from the edges.\n` +
`- Recommended sizes are minimums. Export photos as JPG (quality 80–85) and keep each under about 400 KB; the sync tool warns above 600 KB. The hero video should be under about 8 MB (the tool warns above 12 MB).\n` +
`- **Essential** means the page looks unfinished without it. **Optional** means the layout works without it, but the real file improves the page.\n` +
`- Only use photographs and footage that REAL BOXING owns or has written permission to publish. Fighter, client and testimonial media need that person's approval.\n` +
`- No stock, AI-generated or internet images are used anywhere on this site. The only artwork is the client's own logo.\n` +
`- A slot with no file simply keeps its quiet frame and one-line note. Nothing breaks.\n\n` +
`**Totals:** ${rows.length} slots — ${ess} essential, ${rows.length - ess} optional; ${rows.filter((r) => r.kind === 'video').length} of them videos.\n\n`;

pages.forEach((p) => {
  md += `## ${p}\n\n| Filename | Section | Required content | Orientation | Ratio | Recommended size | Duration | Priority |\n|---|---|---|---|---|---|---|---|\n`;
  rows.filter((r) => r.page === p).forEach((r) => {
    md += `| \`${r.kind === 'video' ? 'videos' : 'images'}/${r.file}\` | ${r.section} | ${r.instruction.replace(/\|/g, '/')} | ${r.orientation} | ${r.ratio} | ${r.minRes} | ${r.duration || '—'} | ${r.essential ? '**Essential**' : 'Optional'} |\n`;
  });
  md += '\n';
});

md += `## Logo and icon files\n\n` +
`Already in \`images/\` (the client's logo): \`logo.png\`, \`logo-192.png\`, \`logo-96.png\`, \`favicon-64.png\`, \`apple-touch-icon.png\`, \`og-default.jpg\`. The sync tool ignores them. See README, "The logo".\n`;
fs.writeFileSync(path.join(root, 'ASSETS-GUIDE.md'), md);
console.log('ASSETS-GUIDE.md written (' + rows.length + ' slots)');
