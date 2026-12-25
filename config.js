/* ═══ THE ONLY FILE WITH THIS WEDDING'S DATA. Fill every value from the invitation files (see HANDOVER.md). ═══ */
window.WEDDING = {
  slug: 'gerges-tarneem',                     // same slug the invitation's RSVP form sends
  couple: 'Gerges & Tarneem',                 // the main title on the login screen and header
  coupleAr: 'جرجس وترنيم',                            // Arabic names, shown when the page is in Arabic ('' = use couple)
  eventDate: '2027-02-01',                           // wedding day 'YYYY-MM-DD' for the header countdown ('' = no countdown)
  url: 'https://gerges-tarneem-w.vercel.app/',       // invitation base URL, ends with /
  defaultLang: 'en',                       // language the admin opens in: 'ar' or 'en' (the user's own switch wins)
  arPath: '',                            // path of the Arabic page ('' if the main page is the Arabic one)

  features: {
    guests: false,         // guest list + send over WhatsApp
    groups: false,         // with a guest list: whose family / whose friends / work
    card: false,           // personal invitation card tab
    linkReplies: false,     // invitations sent by name (with a guest list): offer to link a reply to a listed guest
    wishes: false,         // guest wishes / drawings (only if the invitation's RSVP form has them)
    guestbook: true,     // invitation has a guest book (messages saved per slug)
    companions: true,      // "number of guests" + their names (false = one person per invitation)
    languages: ['en']  // languages the invitation exists in
  },
  locked: { guests: true, card: true, media: true },   // locked tabs: only RSVP works. Set false ONLY when the owner asks
  mediaApi: '',            // photo/video Worker URL of THIS wedding. '' = Media tab hidden

  accent: '#c9a24b',              // optional main color from the invitation, e.g. '#B8963E'

  senders: { groom: 'Gerges', bride: 'Tarneem' },   // signs the message

  /* one WhatsApp message per language, used by BOTH the guest list and the card */
  message: {
    ar: (name, link, sender) => `تحية طيبة يا ${name}،\nيسعدني أن أدعوك لمشاركتي فرحتي، ويشرّفني حضورك.\n\nالاثنين 1 فبراير 2027 · 5:00 مساءً\nكنيسة قصر الدوبارة الإنجيلية\n\nدعوتك الخاصة:\n${link}\n\n${sender}`,
    en: (name, link, sender) => `Dear ${name},\n${sender} warmly invites you to our wedding, and your presence would mean a lot.\nMonday, 1 February 2027 · 5:00 PM\nKasr El Dobara Evangelical Church\n\nYour invitation:\n${link}`
  },

  /* texts drawn on the card */
  card: {
    ar: { eyebrow: 'دعوة زفاف', n1: 'جرجس', n2: 'ترنيم', invite: 'يتشرّفان بدعوتكم لمشاركتهما فرحتهما', dear: 'ضيفنا العزيز',
          date: '1 فبراير 2027', time: '5:00 مساءً', venue1: 'كنيسة قصر الدوبارة الإنجيلية', venue2: '' },
    en: { eyebrow: 'Wedding Invitation', n1: 'Gerges', n2: 'Tarneem', invite: 'Request the pleasure of your presence', dear: 'Dear',
          date: '1 February 2027', time: '5:00 PM', venue1: 'Kasr El Dobara Evangelical Church', venue2: '' }
  }
};
