/* ==========================================================================
   REAL BOXING — all editable content lives in this file.
   Text: an empty value ('') shows a short grey hint on the site. Type the real
   text between the quotes and the hint disappears.
   Photos and videos: save the file with the name listed in the registry below into
   /images or /videos, then run  node tools/sync-assets.js  (see README.md).
   ========================================================================== */
(function () {
  'use strict';

  const assets = {};
  const pad = (n) => String(n).padStart(2, '0');
  /* hint = the one line shown on the site while the file is missing.
     instruction/orientation/ratio/minRes/duration = detail for ASSETS-GUIDE.md only (never shown on the site). */
  function add(key, o) { assets[key] = Object.assign({ kind: 'image', essential: true }, o); }

  /* ---------- Main page ---------- */
  add('hero-video', { kind: 'video', file: 'real-boxing-training.mp4', page: 'Main page', section: 'Hero (top of the page)', playback: 'ambient', fallback: 'hero-photo',
    hint: 'Gym training video goes here.', instruction: 'Cinematic landscape video of REAL BOXING training — Waleed with a fighter, padwork, heavy bag, gym atmosphere.',
    orientation: 'Landscape', ratio: '16:9', minRes: '1920×1080px (MP4 / H.264, under 8 MB, no audio needed)', duration: '10–20 seconds (loops)', alt: 'REAL BOXING training in Dubai' });
  add('hero-photo', { file: 'real-boxing-hero.jpg', page: 'Main page', section: 'Hero (photo instead of video)', essential: false,
    hint: 'Wide gym photo goes here.', instruction: 'Cinematic hero photograph of training — only used if there is no hero video.',
    orientation: 'Landscape', ratio: '16:9', minRes: '2400×1350px', alt: 'Boxing training at REAL BOXING in Dubai' });
  add('coach-portrait', { file: 'waleed-portrait.jpg', page: 'Main page', section: 'About Waleed',
    hint: 'Portrait of Waleed goes here.', instruction: 'Professional portrait of Waleed in the gym — confident, authentic, dark cinematic light.',
    orientation: 'Portrait', ratio: '4:5', minRes: '1600×2000px', alt: 'Waleed, boxing coach and founder of REAL BOXING' });

  for (let i = 1; i <= 3; i++) {
    const n = pad(i);
    add('fighter-' + n, { file: 'fighter-' + n + '.jpg', page: 'Main page', section: 'Fighter ' + n + ' (card and pop-up)',
      hint: 'Fighter photo goes here.', instruction: 'Fighter portrait or action photo.', orientation: 'Portrait', ratio: '4:5', minRes: '1200×1500px', alt: 'REAL BOXING fighter ' + n });
  }

  add('coaching-photo', { file: 'coaching.jpg', page: 'Main page', section: 'Coaching',
    hint: 'Photo of Waleed coaching goes here.', instruction: 'Waleed coaching a client — padwork or technique work, close and natural.',
    orientation: 'Portrait', ratio: '4:5', minRes: '1400×1750px', alt: 'Waleed coaching a client at REAL BOXING' });

  /* Gallery: l = landscape photo, p = portrait photo, v = short video clip */
  const gallery = [
    ['l', 'Padwork photo goes here.'], ['p', 'Heavy bag photo goes here.'], ['v', 'Short gym clip goes here.'],
    ['p', 'Hands and wraps close-up goes here.'], ['l', 'Gym atmosphere photo goes here.'], ['v', 'Short footwork clip goes here.']
  ];
  const galleryKeys = []; let vc = 0;
  gallery.forEach(([t, hint], idx) => {
    const n = pad(idx + 1), key = 'gallery-' + n; galleryKeys.push(key);
    if (t === 'v') { vc++; add(key, { kind: 'video', file: 'boxing-gallery-video-' + pad(vc) + '.mp4', essential: false, page: 'Main page', section: 'Gallery — item ' + n, playback: 'ambient',
      hint, instruction: 'Short training clip.', orientation: 'Landscape', ratio: '16:9', minRes: '1280×720px (MP4 / H.264, under 6 MB)', duration: '5–15 seconds', alt: 'REAL BOXING training clip' }); }
    else if (t === 'p') add(key, { file: 'boxing-gallery-' + n + '.jpg', essential: false, page: 'Main page', section: 'Gallery — item ' + n,
      hint, instruction: 'Portrait training photo.', orientation: 'Portrait', ratio: '4:5', minRes: '1200×1500px', alt: 'REAL BOXING training photograph' });
    else add(key, { file: 'boxing-gallery-' + n + '.jpg', essential: false, page: 'Main page', section: 'Gallery — item ' + n,
      hint, instruction: 'Landscape training photo.', orientation: 'Landscape', ratio: '3:2', minRes: '1800×1200px', alt: 'REAL BOXING training photograph' });
  });

  /* ======================================================================
     SITE CONFIGURATION
     ====================================================================== */
  window.RB_CONFIG = {

    site: {
      name: 'REAL BOXING',
      tagline: 'Professional Boxing Coaching in Dubai',
      url: 'https://realboxing.club'            // change it with: node tools/set-domain.js https://your-domain
    },

    contact: {
      whatsappNumber: '447828663682',      // digits only, with country code, e.g. 9715XXXXXXXX
      whatsappDefaultMessage: 'Hello REAL BOXING, I am interested in finding out more about your coaching services. Could you please provide further information?',
      email: '',
      phoneDisplay: '+44 7828 663682',        // how the number should look, e.g. +971 5X XXX XXXX
      location: {
        city: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE',
        venueName: '365 FITNESS CLUB', streetAddress: '26th street - Al Quoz 4th - Dubai',
        mapEmbedUrl: '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3612.8243884674616!2d55.228053975463254!3d25.107805277768666!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e5f69635e37052b%3A0x9d965e98a5e400f8!2s365%20FITNESS%20CLUB!5e0!3m2!1sen!2sae!4v1797430822366!5m2!1sen!2sae" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>',       // Google Maps → Share → Embed a map → copy only the src="…" link. The map appears once this is filled.
        mapLink: ''
      },
      openingHours: '5AM-10PM'
    },

    social: {
      brand: { label: '@realboxingdubai', url: 'https://www.instagram.com/realboxingdubai/' },
      coach: { label: '@waleed9', url: 'https://www.instagram.com/waleed9/' }
    },

    booking: { provider: 'whatsapp', externalUrl: '', confirmationNote: 'An enquiry is not a confirmed booking. We will contact you to agree a time.' },
    form: { endpoint: 'https://formspree.io/f/mdaqlvpj' },    // form service URL — see README
    analytics: { provider: '', id: '', plausibleDomain: '' },

    /* The links in the header and footer. Each one scrolls to a section of the main page (the section's id). */
    nav: [
      { label: 'About', id: 'about' },
      { label: 'Fighters', id: 'fighters' },
      { label: 'Coaching', id: 'coaching' },
      { label: 'Clients', id: 'clients' }
    ],

    /* About Waleed. bio: blank line = new paragraph. Empty values show a grey hint. */
    coach: {
      name: 'Waleed',
      fullName: '',
      bio: '',
      facts: [
        { label: 'Experience', value: '', hint: 'Years of coaching.' },
        { label: 'Background', value: '', hint: 'His boxing background.' },
        { label: 'Qualifications', value: '', hint: 'Certifications he holds.' }
      ]
    },

    /* Fighters — set permissionConfirmed: true once the fighter has approved their details.
       Tapping a fighter opens a pop-up with these details. */
    fighters: [1, 2, 3].map((i) => ({
      id: 'fighter-' + pad(i), assetKey: 'fighter-' + pad(i),
      name: '', category: '', division: '', record: '',
      bio: '', highlights: [], social: '', permissionConfirmed: false
    })),

    /* Coaching — one line each. Prices live on the booking page (packages below). */
    services: [
      { id: 'private', title: 'Private Boxing Coaching', short: 'One-to-one coaching built around you.' },
      { id: 'group', title: 'Group Boxing Training', short: 'Coach-led sessions with a technical focus.' },
      { id: 'competitive', title: 'Competitive Boxing Development', short: 'Development and preparation for the ring.' },
      { id: 'programmes', title: 'Personalised Training Programmes', short: 'A personal plan built around your goals.' }
    ],

    /* Booking page price list. price: '' shows a grey hint. onEnquiry: true shows "On enquiry" instead. */
    packages: [
      { id: 'single', name: 'Single Session', price: '', note: '' },
      { id: 'five', name: '5-Session Package', price: '', note: '' },
      { id: 'ten', name: '10-Session Package', price: '', note: '' },
      { id: 'monthly', name: 'Monthly Coaching', price: '', note: '' },
      { id: 'group', name: 'Group Training Package', price: '', note: '' },
      { id: 'bespoke', name: 'Competitive Development', price: '', note: '', onEnquiry: true }
    ],

    process: [
      { title: 'Enquire', text: 'Message us on WhatsApp or send the form.' },
      { title: 'Talk', text: 'We reply to agree a time that suits you.' },
      { title: 'Confirm', text: 'Your session is booked once a time is agreed.' }
    ],

    /* Real, client-approved reviews only. */
    testimonials: [1, 2, 3].map((i) => ({ id: 't-' + pad(i), name: '', trainingType: '', text: '', permissionConfirmed: false })),

    gallery: galleryKeys,
    assets: assets
  };
})();
