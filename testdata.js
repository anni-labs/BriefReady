/* testdata.js - the requests and the fake AI replies that tests.html checks.
   Owner: Member 4 (language and testing).

   HOW TO ADD A REQUEST
   Copy one block, change the text, and write what a careful person would say the right answer is.
   expect:       points that must be present. cat = category, has = words that must appear in the meaning or the quote,
                 status (optional) = 'confirmed' or 'unclear'.
   not:          points that must NOT be present.
   checklist:    what each checklist row must say ('confirmed', 'unclear', 'missing', or null if the row must not be shown).
   notUnderstood: the clauses that nothing should have understood. The count must match exactly.

   These 12 are STARTERS written to get you going. The plan needs 30 requests (10 in Hinglish, 10 held back).
   Write your own, label them by hand BEFORE you run them, and keep the held-back 10 out of your word-list tuning. */
(function (root) {
  var BR = root.BR = root.BR || {};

  BR.TEST_REQUESTS = [
    { id: 'S01', lang: 'Hinglish', set: 'starter',
      text: 'Bhai bakery ke liye ek modern website chahiye, jaldi. Menu page aur contact form hona chahiye. Photos hum denge. Online payment abhi nahi.',
      expect: [
        { cat: 'deliverable', has: 'website for bakery', status: 'confirmed' },
        { cat: 'vague', has: 'modern', status: 'unclear' },
        { cat: 'vague', has: 'jaldi', status: 'unclear' },
        { cat: 'feature', has: 'menu page', status: 'confirmed' },
        { cat: 'feature', has: 'contact form', status: 'confirmed' },
        { cat: 'responsibility', has: 'photos', status: 'confirmed' },
        { cat: 'exclusion', has: 'online payment', status: 'confirmed' }
      ],
      not: [{ cat: 'feature', has: 'online payment' }],
      checklist: { pages: 'confirmed', deadline: 'unclear', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S02', lang: 'Hinglish', set: 'starter',
      text: 'Mujhe apni gym ke liye logo chahiye. Budget Rs 5000 hai. 20 December tak chahiye. Colour baad mein decide karenge.',
      expect: [
        { cat: 'deliverable', has: 'logo for gym', status: 'confirmed' },
        { cat: 'budget', has: '5000', status: 'confirmed' },
        { cat: 'date', has: '20 december', status: 'confirmed' }
      ],
      not: [],
      checklist: { pages: null, deadline: 'confirmed', content: null, done: 'missing', budget: 'confirmed' },
      notUnderstood: ['Colour baad mein decide karenge'] },

    { id: 'S03', lang: 'English', set: 'starter',
      text: 'We want a landing page for our yoga studio. Include a contact form and a gallery. Deadline is 15 January. Budget around ₹20,000.',
      expect: [
        { cat: 'deliverable', has: 'landing page', status: 'confirmed' },
        { cat: 'feature', has: 'contact form', status: 'confirmed' },
        { cat: 'feature', has: 'gallery', status: 'confirmed' },
        { cat: 'date', has: '15 january', status: 'confirmed' },
        { cat: 'budget', has: '20,000', status: 'confirmed' }
      ],
      not: [],
      checklist: { pages: 'confirmed', deadline: 'confirmed', content: 'missing', done: 'missing', budget: 'confirmed' },
      notUnderstood: [] },

    { id: 'S04', lang: 'Hinglish', set: 'starter',
      text: 'Hume ek online store banana hai. Login nahi chahiye lekin payment gateway chahiye. 25 din mein ready chahiye.',
      expect: [
        { cat: 'deliverable', has: 'online store', status: 'confirmed' },
        { cat: 'exclusion', has: 'login', status: 'confirmed' },
        { cat: 'feature', has: 'online payment', status: 'confirmed' },
        { cat: 'date', has: '25 din', status: 'confirmed' }
      ],
      not: [{ cat: 'feature', has: 'login' }],
      checklist: { pages: 'missing', deadline: 'confirmed', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S05', lang: 'English', set: 'starter',
      text: 'Need a simple site by Friday, but launch can be Monday, and no payment needed.',
      expect: [
        { cat: 'date', has: 'friday', status: 'unclear' },
        { cat: 'date', has: 'monday', status: 'unclear' },
        { cat: 'vague', has: 'simple', status: 'unclear' },
        { cat: 'exclusion', has: 'payment', status: 'confirmed' }
      ],
      not: [{ cat: 'feature', has: 'payment' }],
      checklist: { pages: 'missing', deadline: 'unclear', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S06', lang: 'English', set: 'starter',
      text: 'Build a modern website quickly.',
      expect: [
        { cat: 'deliverable', has: 'website', status: 'confirmed' },
        { cat: 'vague', has: 'modern', status: 'unclear' },
        { cat: 'vague', has: 'quickly', status: 'unclear' }
      ],
      not: [],
      checklist: { pages: 'missing', deadline: 'unclear', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S07', lang: 'Hinglish', set: 'starter',
      text: 'Restaurant ke liye website banani hai. Menu page, gallery aur booking chahiye. Mobile pe achha chalna chahiye. Hindi aur English dono mein.',
      expect: [
        { cat: 'deliverable', has: 'website for restaurant', status: 'confirmed' },
        { cat: 'feature', has: 'menu page', status: 'confirmed' },
        { cat: 'feature', has: 'gallery', status: 'confirmed' },
        { cat: 'feature', has: 'booking', status: 'confirmed' },
        { cat: 'constraint', has: 'mobile', status: 'unclear' },
        { cat: 'constraint', has: 'hindi', status: 'confirmed' }
      ],
      not: [],
      checklist: { pages: 'confirmed', deadline: 'missing', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S08', lang: 'English', set: 'starter',
      text: 'Hi! We need a brochure for our dental clinic. 4 pages, A4 size. Please send it within 10 days. Our email is info@smile.com.',
      expect: [
        { cat: 'deliverable', has: 'brochure for dental clinic', status: 'confirmed' },
        { cat: 'feature', has: '4 pages', status: 'confirmed' },
        { cat: 'constraint', has: 'a4', status: 'confirmed' },
        { cat: 'date', has: '10 days', status: 'confirmed' },
        { cat: 'other', has: 'contact detail', status: 'confirmed' }
      ],
      not: [],
      checklist: { pages: null, deadline: 'confirmed', content: null, done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S09', lang: 'Hinglish', set: 'starter',
      text: 'Ek poster banana hai diwali sale ke liye. Size A3 hona chahiye. Parso tak chahiye. Photos ham denge.',
      expect: [
        { cat: 'deliverable', has: 'poster for diwali sale', status: 'confirmed' },
        { cat: 'constraint', has: 'a3', status: 'confirmed' },
        { cat: 'date', has: 'parso', status: 'confirmed' },
        { cat: 'responsibility', has: 'photos', status: 'confirmed' }
      ],
      not: [],
      checklist: { pages: null, deadline: 'confirmed', content: null, done: 'missing', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S10', lang: 'English', set: 'starter',
      text: 'We want to add a booking system and online payment to our existing website. No need for login. We will provide all text and photos. It is done when our team approves it.',
      expect: [
        { cat: 'feature', has: 'booking', status: 'confirmed' },
        { cat: 'feature', has: 'online payment', status: 'confirmed' },
        { cat: 'exclusion', has: 'login', status: 'confirmed' },
        { cat: 'responsibility', has: 'text', status: 'confirmed' },
        { cat: 'responsibility', has: 'photos', status: 'confirmed' },
        { cat: 'done', has: 'done when', status: 'confirmed' }
      ],
      not: [{ cat: 'feature', has: 'login' }],
      checklist: { pages: 'missing', deadline: 'missing', content: 'confirmed', done: 'confirmed', budget: 'missing' },
      notUnderstood: [] },

    { id: 'S11', lang: 'Hinglish', set: 'starter',
      text: 'Mere restaurant ka website bana do. Kuch bhi simple sa chalega. Budget kam hai, sasta chahiye.',
      expect: [
        { cat: 'deliverable', has: 'website', status: 'confirmed' },
        { cat: 'vague', has: 'simple', status: 'unclear' },
        { cat: 'vague', has: 'sasta', status: 'unclear' }
      ],
      not: [],
      checklist: { pages: 'missing', deadline: 'missing', content: 'missing', done: 'missing', budget: 'unclear' },
      notUnderstood: ['Budget kam hai'] },

    { id: 'S12', lang: 'English', set: 'starter',
      text: 'Not a big website, just a simple one-page site. Don\'t add a blog. We can\'t pay more than Rs 8000.',
      expect: [
        { cat: 'feature', has: 'one-page', status: 'confirmed' },
        { cat: 'vague', has: 'simple', status: 'unclear' },
        { cat: 'exclusion', has: 'blog', status: 'confirmed' }
      ],
      not: [{ cat: 'exclusion', has: 'website' }],
      checklist: { pages: 'confirmed', deadline: 'missing', content: 'missing', done: 'missing', budget: 'missing' },
      notUnderstood: ['Not a big website', 'We can\'t pay more than Rs 8000'] }
  ];

  /* Fake AI replies that a careless AI could send. Every one of these must be caught by the checks in validator.js.
     The text below is split into clauses by code, so the clause numbers are: 1 Hi, 2 the website clause, 3 the payment clause,
     4 the photos clause, 5 the phone clause. */
  var T = 'Hi! Bhai bakery ke liye modern website chahiye. Online payment abhi nahi. Photos hum denge. Call me on 98765 43210.';
  function reply(points) { return JSON.stringify({ points: points }); }

  BR.FAKE_AI = [
    { id: 'F01', name: 'Reply is chatty text, not JSON', text: T, raw: 'Sure! Here are the points: website, menu page, no payment.', expect: 'reply' },
    { id: 'F02', name: 'JSON, but no points list', text: T, raw: '{"result":"ok"}', expect: 'reply' },
    { id: 'F03', name: 'Unknown category', text: T, raw: reply([{ clause: 2, category: 'priority', meaning: 'Website', quote: 'website' }]), expect: 'reply' },
    { id: 'F04', name: 'Empty quote', text: T, raw: reply([{ clause: 2, category: 'deliverable', meaning: 'Website', quote: '' }]), expect: 'reply' },
    { id: 'F05', name: 'Invented quote that is not in the clause', text: T, raw: reply([{ clause: 2, category: 'deliverable', meaning: 'Online store with 500 products', quote: 'online store with 500 products' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F06', name: 'Clause number that does not exist', text: T, raw: reply([{ clause: 9, category: 'deliverable', meaning: 'Website', quote: 'website' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F07', name: 'Negation flipped: "Online payment abhi nahi" read as a feature', text: T, raw: reply([{ clause: 3, category: 'feature', meaning: 'Online payment', quote: 'Online payment' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F08', name: 'Exclusion whose quote leaves out the negation', text: T, raw: reply([{ clause: 3, category: 'exclusion', meaning: 'No online payment', quote: 'Online payment' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F09', name: 'Point attached to the greeting clause', text: T, raw: reply([{ clause: 1, category: 'deliverable', meaning: 'Greeting', quote: 'Hi' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F10', name: 'Quote taken from a different clause', text: T, raw: reply([{ clause: 4, category: 'deliverable', meaning: 'Website', quote: 'website' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F11', name: 'Quote that repeats a phone number the browser hid', text: T, raw: reply([{ clause: 5, category: 'other', meaning: 'Phone number', quote: '98765 43210' }]), expect: 'points', rejected: 1, accepted: 0 },
    { id: 'F12', name: 'Mixed reply: one good point, one invented', text: T, raw: reply([
      { clause: 2, category: 'deliverable', meaning: 'Website for bakery', quote: 'website' },
      { clause: 2, category: 'feature', meaning: 'Delivery tracking', quote: 'delivery tracking' }]), expect: 'points', rejected: 1, accepted: 1 },
    { id: 'F14', name: 'Reply wrapped in a code fence (some AIs do this): accepted', text: T, raw: '```json\n' + reply([{ clause: 2, category: 'deliverable', meaning: 'Website for bakery', quote: 'website' }]) + '\n```', expect: 'points', rejected: 0, accepted: 1 },
    { id: 'F13', name: 'A real quote with a vague word: accepted, but code labels it Unclear', text: T, raw: reply([{ clause: 2, category: 'feature', meaning: 'Modern website', quote: 'modern website' }]), expect: 'points', rejected: 0, accepted: 1, status: 'unclear' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
