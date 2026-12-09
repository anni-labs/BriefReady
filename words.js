/* words.js - the word lists that rules.js and validator.js use.
   Owner: Member 4 (language and testing).
   To teach BriefReady a new word, add it to a list here. No other file needs to change. */
(function (root) {
  var BR = root.BR = root.BR || {};

  /* Vague words. 'group' says what is left open. Each pattern also catches spelling variants. */
  BR.VAGUE = [
    { group: 'style', ask: 'style',
      re: /\b(modern|moden|simple|simply|clean|minimal(?:ist)?|elegant|stylish|sleek|attractive|beautiful|nice|good[- ]looking|professional|premium|classy|catchy|trendy|fresh|unique|creative|awesome|sundar|badiya|mast)\b/i },
    { group: 'time', ask: 'time',
      re: /\b(asap|a\.s\.a\.p|urgent(?:ly)?|quick(?:ly)?|soon|immediately|rush|jaldi|jldi|jaldee|jald|turant|shortly|at the earliest|as soon as possible)\b/i },
    { group: 'amount', ask: 'amount',
      re: /\b(few|some|several|many|lots? of|bahut|thode|thoda|kuch|etc|multiple)\b/i },
    { group: 'budget', ask: 'budget',
      re: /\b(cheap|cheaper|affordable|low[- ]cost|budget[- ]friendly|sasta|sasti|reasonable|not too expensive)\b/i },
    { group: 'quality', ask: 'quality',
      re: /\b(easy|user[- ]friendly|smooth|fast|secure|best|better|good|accha|acha|achha|achhi|acchi)\b/i }
  ];

  /* Small words that may sit in front of the thing a request is for ("apni gym ke liye", "ek bakery ke liye"). */
  BR.PURPOSE_SKIP = ['apni', 'apna', 'apne', 'mera', 'meri', 'mere', 'hamara', 'hamari', 'hamare', 'humara', 'humari', 'humare', 'ek', 'is', 'iss', 'us', 'uss', 'our', 'my', 'the'];

  /* Words that turn a statement around. Negation only counts inside its own clause. */
  BR.NEGATION_RE = /\b(not|no|without|never|don'?t|dont|doesn'?t|won'?t|can'?t|cannot|nahi|nahin|nhi|mat|bina)\b/i;

  /* Greetings and filler. A clause made only of these is skipped, not reported as "Not understood". */
  BR.FILLER = ['hi', 'hello', 'hey', 'hii', 'hiii', 'bhai', 'bro', 'sir', 'madam', 'dear', 'please', 'pls', 'plz',
    'thanks', 'thank', 'you', 'regards', 'ok', 'okay', 'sure', 'yes', 'haan', 'namaste', 'namaskar', 'good',
    'morning', 'evening', 'afternoon', 'kindly', 'ji', 'yaar', 'boss', 'sorry', 'btw', 'so', 'well', 'also',
    'and', 'aur', 'dost', 'sirji', 'team', 'there'];

  /* Words that show a clause is asking for something. Used when deciding where to split a sentence. */
  BR.CUE_RE = /\b(need|needs|needed|want|wants|wanted|should|must|require|required|include|including|add|make|build|create|design|develop|chahiye|chahie|chahiyeh|hona|hogi|honi|hoga|banao|banana|bana|dena|karna|denge|will|have to|has to|deliver|launch)\b/i;

  /* Things a project can be about. 'web' marks website-like work, so the checklist asks about pages and page text.
     'page' marks things that count as a page. Order matters: the first pattern to claim a phrase wins. */
  BR.KEYWORDS = [
    // pages and functions first, because they are the most specific
    { cat: 'feature', label: 'Home page', re: /\bhome ?page\b/i, page: true },
    { cat: 'feature', label: 'About page', re: /\babout(?: us)? page\b/i, page: true },
    { cat: 'feature', label: 'Contact page', re: /\bcontact(?: us)? page\b/i, page: true },
    { cat: 'feature', label: 'Menu page', re: /\bmenu page\b/i, page: true },
    { cat: 'feature', label: 'Services page', re: /\bservices? page\b/i, page: true },
    { cat: 'feature', label: 'Products page', re: /\bproducts? (?:page|catalogue|catalog)\b/i, page: true },
    { cat: 'feature', label: 'Pricing page', re: /\bpricing(?: page)?\b/i, page: true },
    { cat: 'feature', label: 'Gallery', re: /\b(?:photo |image )?gallery\b/i, page: true },
    { cat: 'feature', label: 'Blog', re: /\bblogs?\b/i, page: true },
    { cat: 'feature', label: 'FAQ', re: /\bfaqs?\b/i, page: true },
    { cat: 'feature', label: 'Testimonials', re: /\btestimonials?\b/i, page: true },
    { cat: 'feature', label: 'Page count', re: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]?pages?\b|\b(?:single|one)[- ]page\b/i, page: true, withQuote: true },
    { cat: 'feature', label: 'Contact form', re: /\b(?:contact(?: us)?|enquiry|inquiry) form\b/i },
    { cat: 'feature', label: 'Online payment', re: /\b(?:online payments?|payment gateway|payments?|razorpay|paytm|upi|stripe)\b/i },
    { cat: 'feature', label: 'Online ordering', re: /\b(?:online order(?:ing|s)?|order(?:ing)? online)\b/i },
    { cat: 'feature', label: 'Booking', re: /\b(?:booking|appointment|reservation)s?(?: system| form| feature)?\b/i },
    { cat: 'feature', label: 'Login', re: /\b(?:log ?in|login|sign ?in)\b/i },
    { cat: 'feature', label: 'Sign-up', re: /\b(?:sign ?up|registration)\b/i },
    { cat: 'feature', label: 'Search', re: /\bsearch(?: bar| feature| option)?\b/i },
    { cat: 'feature', label: 'Cart and checkout', re: /\b(?:add to cart|cart|checkout)\b/i },
    { cat: 'feature', label: 'Newsletter', re: /\b(?:newsletter|subscribe)\b/i },
    { cat: 'feature', label: 'WhatsApp button', re: /\bwhats ?app (?:button|chat|link|integration|number)\b/i },
    { cat: 'feature', label: 'Map', re: /\b(?:google )?maps?\b|\blocation map\b/i },
    { cat: 'feature', label: 'Admin panel', re: /\badmin(?: panel| dashboard| login)?\b|\bdashboard\b/i },
    { cat: 'feature', label: 'Multiple languages', re: /\bmulti-?lingual|multi-?language|language switch(?:er)?\b/i },
    { cat: 'feature', label: 'Social media links', re: /\bsocial (?:media )?(?:links|icons|buttons|feeds?)\b|\binstagram (?:feed|link)s?\b/i },
    { cat: 'feature', label: 'SEO', re: /\bseo\b/i },
    { cat: 'feature', label: 'Live chat', re: /\blive chat\b/i },
    // what is being made
    { cat: 'deliverable', label: 'Online store', re: /\b(?:online (?:store|shop)|e-?commerce(?: site| website)?|shopping (?:site|website))\b/i, web: true },
    { cat: 'deliverable', label: 'Landing page', re: /\blanding[- ]page\b/i, web: true, page: true },
    { cat: 'deliverable', label: 'Mobile app', re: /\b(?:mobile app|android app|ios app|app)\b/i, web: true },
    { cat: 'deliverable', label: 'Website', re: /\b(?:web ?site|web ?app|site|portfolio)\b/i, web: true },
    { cat: 'deliverable', label: 'Logo', re: /\blogos?\b/i },
    { cat: 'deliverable', label: 'Poster', re: /\bposters?\b/i },
    { cat: 'deliverable', label: 'Banner', re: /\bbanners?\b/i },
    { cat: 'deliverable', label: 'Flyer', re: /\b(?:flyers?|pamphlets?|leaflets?)\b/i },
    { cat: 'deliverable', label: 'Brochure', re: /\bbrochures?\b/i },
    { cat: 'deliverable', label: 'Video', re: /\b(?:videos?|reels?)\b/i },
    { cat: 'deliverable', label: 'Presentation', re: /\b(?:ppt|powerpoint|presentation|pitch deck)\b/i },
    { cat: 'deliverable', label: 'Business card', re: /\b(?:visiting|business) cards?\b/i },
    { cat: 'deliverable', label: 'Invitation', re: /\b(?:invitations?|invites?)\b/i },
    { cat: 'deliverable', label: 'Chatbot', re: /\bchat ?bot\b/i },
    // limits and conditions
    { cat: 'constraint', label: 'Mobile-friendly', re: /\b(?:mobile[- ]friendly|works? on (?:mobile|phones?)|responsive|mobile\s+(?:pe|par|mein|me)\s+(?:(?:achha|accha|acha|sahi)\s+)?(?:chal\w*|work\w*|dikh\w*|khul\w*))\b/i },
    { cat: 'constraint', label: 'Language', re: /\b(?:in (?:hindi|marathi|english|gujarati|tamil|telugu|bengali)|hindi (?:and|aur) english|english (?:and|aur) hindi|bilingual)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Tool or platform named', re: /\b(?:wordpress|wix|shopify|react|next\.?js|php|flutter)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Size', re: /\b(?:a[0-6]|1080p|square|story size)\b(?: size)?/i, withQuote: true }
  ];

  /* Things a client may say they will give (or ask you to give). */
  BR.ITEMS = {
    photos: { re: /\b(?:photos?|pictures?|images?|pics?|photographs?)\b/i, label: 'photos' },
    text: { re: /\b(?:text|content|copy|matter|write-?up|descriptions?|likhna|likhai|material)\b/i, label: 'page text' },
    logo: { re: /\blogo\b/i, label: 'the logo' },
    videos: { re: /\bvideos?\b/i, label: 'videos' },
    domain: { re: /\b(?:domain|hosting|server)\b/i, label: 'domain and hosting' },
    menu: { re: /\bmenu\b/i, label: 'the menu' },
    products: { re: /\bproducts?\b/i, label: 'product details' }
  };
  BR.OWNER_CLIENT_RE = /\b(?:hum|ham|main|mai|we|i|client|customer)\s*(?:'ll|\s+will|\s+shall)?\s*(?:den[ge]*|dun[ga]*|dungi|karenge|bhejenge|provide|give|send|supply|share|write|prepare|handle|arrange|upload)\b/i;
  BR.OWNER_BUILDER_RE = /\b(?:aap(?: log)?|tum|you|developer|designer)\s*(?:'ll|\s+will|\s+shall)?\s*(?:den[ge]*|karna|karoge|karenge|likhna|likhoge|provide|give|send|write|prepare|handle|make|design|arrange)\b/i;

  /* Words that show a date is a deadline. */
  BR.DEADLINE_CUE_RE = /\b(?:by|before|till|until|within|deliver(?:y|ed)?|ready|live|launch(?:ed)?|submit|tak|pehle|deadline|due|complete(?:d)?|finish(?:ed)?)\b|\bin\s+(?:\d+|one|two|three|four|five|six|seven|ten|a|an)\b/i;

  /* Phrases that say when the work counts as finished. */
  BR.DONE_RE = /\b(?:done|complete|completed|finished|ready|approved?|accepted?|sign[- ]?off|live)\s+(?:when|once|after|if|only)\b|\bonce\s+(?:you|i|we|the client|my team|our team)\s+(?:approve|accept|are happy|am happy)\b|\bacceptance criteria\b|\buntil\s+(?:i|you|we)\s+(?:approve|am happy|are happy)\b/i;

  /* Words that show something is only for now. */
  BR.FOR_NOW_RE = /\b(?:abhi|for now|right now|currently|filhal|later|baad mein|baad me|phase 2)\b/i;

  /* Time words, so "for 2 weeks" is not read as a purpose such as "for a bakery". */
  BR.TIME_WORDS_RE = /\b(?:day|days|week|weeks|month|months|year|din|hafte|mahine|today|tomorrow|now|ever|example|instance)\b/i;
})(typeof window !== 'undefined' ? window : globalThis);
