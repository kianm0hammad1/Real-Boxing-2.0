#!/usr/bin/env node
/* Usage:
     node tools/set-domain.js https://www.your-domain.com

   Changes the web address that search engines and social-share previews use. It updates every page,
   sitemap.xml, robots.txt and js/config.js in one go.

   The site is already set to https://realboxing.club, so you only need this if the address ever changes
   (for example to https://www.realboxing.club). It finds the address that is set now and swaps it for the new one.
   Safe to run more than once.

   Page addresses are written without ".html" (https://realboxing.club/contact), which is how Cloudflare Pages,
   Netlify and GitHub Pages show them. Add --clean-urls only if you ever find ".html" addresses in the files. */
const fs = require('fs'), path = require('path');

const args = process.argv.slice(2);
const clean = args.includes('--clean-urls');
const arg = args.find((a) => !a.startsWith('--'));
if (!arg || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(arg)) {
  console.error('Give the full https address without a trailing slash, for example:\n  node tools/set-domain.js https://www.realboxing.club');
  process.exit(1);
}

const root = path.join(__dirname, '..');
const cfgPath = path.join(root, 'js/config.js');
const cfg = fs.readFileSync(cfgPath, 'utf8');
const found = /site:\s*\{[^}]*?url:\s*'(https?:\/\/[^'\/]+)\/?'/s.exec(cfg);
const current = found ? found[1] : null;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const olds = ['https://YOUR-DOMAIN.com'];
if (current && current.toLowerCase() !== arg.toLowerCase()) olds.push(current);

const files = fs.readdirSync(root).filter((f) => /\.(html|xml|txt)$/.test(f)).concat(['js/config.js']);
const swap = (text) => {
  let t = text;
  olds.forEach((o) => { t = t.replace(new RegExp(esc(o) + '(?![A-Za-z0-9.-])', 'gi'), arg); });
  if (clean) {
    const o = esc(arg);
    t = t.replace(new RegExp(o + '/index\\.html', 'gi'), arg + '/').replace(new RegExp(o + '/([a-z0-9-]+)\\.html', 'gi'), arg + '/$1');
  }
  return t;
};

let n = 0;
files.forEach((f) => {
  const p = path.join(root, f);
  const s = fs.readFileSync(p, 'utf8');
  const t = swap(s);
  if (t !== s) { fs.writeFileSync(p, t); n++; console.log('updated', f); }
});
if (n) console.log('Done.' + (current && olds.length > 1 ? ' ' + current + ' is now ' + arg + '.' : ''));
else console.log('Nothing to change — the address is already ' + arg + '.');
