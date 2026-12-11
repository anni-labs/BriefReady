/* words.js - the word lists that rules.js and validator.js use.
   Owner: Member 4 (language and testing).
   To teach BriefReady a new word, add it to a list here. No other file needs to change. */
(function (root) {
  var BR = root.BR = root.BR || {};

  /* Vague words. 'group' says what is left open. Each pattern also catches spelling variants. */
  BR.VAGUE = [
    { group: 'style', ask: 'style',
      re: /\b(modern|moden|simple|simply|clean|minimal(?:ist)?|elegant|stylish|sleek|attractive|beautiful|nice|good[- ]looking|professional|premium|classy|catchy|trendy|fresh|unique|creative|awesome|memorable|sundar|badiya|mast)\b/i },
    { group: 'time', ask: 'time',
      re: /\b(asap|a\.s\.a\.p|urgent(?:ly)?|quick(?:ly)?|soon|immediately|rush|jaldi|jldi|jaldee|jald|turant|shortly|at the earliest|as soon as possible)\b/i },
    { group: 'amount', ask: 'amount',
      re: /\b(few|some|several|many|lots? of|bahut|thode|thoda|kuch|etc|multiple)\b/i },
    { group: 'budget', ask: 'budget',
      re: /\b(cheap|cheaper|affordable|low[- ]cost|budget[- ]friendly|sasta|sasti|reasonable|not too expensive|flexible|negotiable|no fixed budget|no budget(?: (?:decided|fixed|set))?(?: yet)?|budget (?:is )?(?:not|nahi) (?:decided|fixed|set|tay)|koi budget nahi|budget nahi hai|not fixed|undecided|tbd)\b/i },
    { group: 'quality', ask: 'quality',
      re: /\b(easy[- ]to[- ]use|easy|user[- ]friendly|smooth|fast|secure|best|better|good|accha|acha|achha|achhi|acchi)\b/i }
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
    { cat: 'feature', label: 'Pages listed', re: /\bpages?\s*(?::|are|needed|required|chahiye|will be)\s*:?\s*[A-Za-z][A-Za-z &\/-]*(?:\s*,\s*[A-Za-z][A-Za-z &\/-]*)+(?:\s*(?:,\s*)?(?:and|aur|&)\s+[A-Za-z][A-Za-z -]*)?/i, page: true, withQuote: true },
    { cat: 'feature', label: 'Home page', re: /\bhome ?page\b/i, page: true },
    { cat: 'feature', label: 'About page', re: /\babout(?: us)? page\b/i, page: true },
    { cat: 'feature', label: 'Contact page', re: /\bcontact(?: us)? page\b/i, page: true },
    { cat: 'feature', label: 'Menu page', re: /\bmenu page\b/i, page: true },
    { cat: 'feature', label: 'Services page', re: /\bservices? page\b/i, page: true },
    { cat: 'feature', label: 'Products page', re: /\bproducts? (?:page|catalogue|catalog)\b/i, page: true },
    { cat: 'feature', label: 'Pricing page', re: /\bpricing(?: page)?\b|\bfees?\s+(?:ka\s+)?(?:table|list|structure|section|page)\b/i, page: true },
    { cat: 'feature', label: 'Gallery', re: /\b(?:photo |image )?gallery\b/i, page: true },
    { cat: 'feature', label: 'Blog', re: /\bblogs?\b/i, page: true },
    { cat: 'feature', label: 'FAQ', re: /\bfaqs?\b/i, page: true },
    { cat: 'feature', label: 'Testimonials', re: /\btestimonials?\b/i, page: true },
    { cat: 'feature', label: 'Page count', re: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]?pages?\b|\b(?:single|one)[- ]page\b/i, page: true, withQuote: true },
    { cat: 'feature', label: 'Contact form', re: /\b(?:contact(?: us)?|enquiry|inquiry) form\b/i },
    { cat: 'feature', label: 'Form', re: /\b(?:admission|enrol(?:l)?ment|application|feedback|order|payment|donation)\s+forms?\b/i, withQuote: true },
    { cat: 'feature', label: 'Online payment', re: /\b(?:payments? (?:through|via|using|with|by) (?:razorpay|paytm|upi|stripe|gpay|phonepe)|online payments?|payment gateway|payments?|razorpay|paytm|upi|stripe)\b/i },
    { cat: 'feature', label: 'Order tracking', re: /\b(?:delivery|order|shipment|parcel) tracking\b|\btrack(?:ing)? (?:my |their |the )?(?:orders?|deliver(?:y|ies)|parcels?|shipments?)\b/i },
    { cat: 'feature', label: 'Donate button', re: /\bdonate\b(?: button| now)?|\bdonation (?:button|form|box)\b/i },
    { cat: 'feature', label: 'Product count', re: /\b(?:about |around |approx\.? |up ?to )?\d+\+?\s+(?:products|items|listings)\b/i, withQuote: true },
    { cat: 'feature', label: 'Online ordering', re: /\b(?:online order(?:ing|s)?|order(?:ing)? online)\b/i },
    { cat: 'feature', label: 'Booking', re: /\b(?:booking|appointment|reservation)s?(?: system| form| feature)?\b/i },
    { cat: 'feature', label: 'Login', re: /\b(?:log[- ]?ins?|sign[- ]?ins?)\b/i },
    { cat: 'feature', label: 'Sign-up', re: /\b(?:sign[- ]?ups?|registration)(?: form)?\b/i },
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
    { cat: 'feature', label: 'Sections', re: /\b(?:[a-z-]+\s+(?:and|aur)\s+)?[a-z-]+\s+(?:alag\s+|separate\s+)?sections?\b/i, page: true, withQuote: true },
    { cat: 'feature', label: 'Resume sections', re: /\b(?:projects|skills|education|achievements)\b/i, page: true, withQuote: true },
    { cat: 'feature', label: 'User action', re: /\b(?:should|must|will|can) be able to [^,.;!?]{3,60}|\b[a-z]+(?:\s+[a-z]+){0,3}\s+(?:dekh|kar|bhar|book|check|khareed|download|upload|order|pay)\s*(?:sakein|sakte|sakta|sakti|sake|paaye|paye)\b/i, withQuote: true },
    // what is being made
    { cat: 'deliverable', label: 'Online store', re: /\b(?:online (?:store|shop)|e-?commerce(?: site| website)?|shopping (?:site|website)|(?:dukaan|dukan)(?!\s+(?:ke|ki|ka|ko|mein|me|pe|par)\b))\b/i, web: true },
    { cat: 'deliverable', label: 'Landing page', re: /\blanding[- ]page\b/i, web: true, page: true },
    { cat: 'deliverable', label: 'Mobile app', re: /\b(?:mobile app|android app|ios app|app)\b/i, web: true, modifier: true },
    { cat: 'deliverable', label: 'Website', re: /\b(?:web ?site|web ?app|site|portfolio)\b/i, web: true, modifier: true },
    { cat: 'deliverable', label: 'Software', re: /\bsoftware\b/i, modifier: true },
    { cat: 'deliverable', label: 'Colour palette', re: /\b(?:brand )?colou?r (?:palette|scheme)\b|\bbrand colou?rs\b/i },
    { cat: 'deliverable', label: 'Logo', re: /\blogos?\b/i },
    { cat: 'deliverable', label: 'Thumbnail', re: /\bthumbnails?\b/i },
    { cat: 'deliverable', label: 'Menu card', re: /\bmenu cards?\b/i },
    { cat: 'deliverable', label: 'Poster', re: /\bposters?\b/i },
    { cat: 'deliverable', label: 'Banner', re: /\bbanners?\b/i },
    { cat: 'deliverable', label: 'Flyer', re: /\b(?:flyers?|pamphlets?|leaflets?)\b/i },
    { cat: 'deliverable', label: 'Brochure', re: /\bbrochures?\b/i },
    { cat: 'deliverable', label: 'Video', re: /\b(?:videos?|reels?|animations?)\b/i, modifier: true, featureAfter: /\b(?:have|has|include|including|with|add|embed|contain\w*)\b[^.]{0,40}$/i },
    { cat: 'deliverable', label: 'Presentation', re: /\b(?:ppt|powerpoint|presentation|pitch deck)\b/i },
    { cat: 'deliverable', label: 'Business card', re: /\b(?:visiting|business) cards?\b/i },
    { cat: 'deliverable', label: 'Invitation', re: /\b(?:invitations?|invites?)\b/i },
    { cat: 'deliverable', label: 'Chatbot', re: /\bchat ?bot\b/i },
    // limits and conditions
    { cat: 'constraint', label: 'Mobile-friendly', re: /\b(?:mobile[- ]friendly|works? on (?:mobile|phones?)|responsive|mobile\s+(?:pe|par|mein|me)\s+(?:(?:achha|accha|acha|sahi)\s+)?(?:chal\w*|work\w*|dikh\w*|khul\w*))\b/i },
    { cat: 'constraint', label: 'Works offline', re: /\b(?:(?:bina|without|no)\s+(?:the\s+)?internet(?:\s+ke)?(?:\s+bhi)?|internet\s+(?:na|nahi|nahin)\s+(?:ho|hone)|works?\s+offline|offline(?:\s+mode)?)\b/i, withQuote: true, keepNeg: true },
    { cat: 'constraint', label: 'Language', re: /\b(?:in (?:hindi|marathi|english|gujarati|tamil|telugu|bengali)|hindi (?:and|aur) english|english (?:and|aur) hindi|bilingual)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Tool or platform named', re: /\b(?:wordpress|wix|shopify|react|next\.?js|php|flutter|github pages|netlify|vercel|firebase|figma|canva|django|laravel)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Platform', re: /\b(?:android|ios|iphone|ipad|windows|macos)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Colours', re: /\b(?:[a-z]+\s+(?:and|aur)\s+)?(?!(?:and|aur|the|our|my|your|their|this|that|these|those|of|in|with|its|for|no|any|some|brand)\b)[a-z]+\s+colou?rs?\b/i, withQuote: true },
    { cat: 'constraint', label: 'Theme', re: /\b(?:theme|vibe)\s+(?:is\s+|of\s+)?(?!is\b)[a-z]+\b/i, withQuote: true },
    { cat: 'constraint', label: 'Length', re: /\b\d+\s*(?:seconds?|secs?|minutes?|mins?)\b/i, withQuote: true },
    { cat: 'constraint', label: 'File format', re: /\b(?:png|svg|jpe?g|gif|webp|psd|mp4|mov|eps)\b(?:\s+(?:and|aur|or)\s+(?:png|svg|jpe?g|gif|webp|psd|mp4|mov|eps)\b)?/i, withQuote: true },
    { cat: 'constraint', label: 'How often', re: /\b(?:roz|rozana|daily|every day|har din|har hafte|weekly|every week|monthly|har mahine)\b/i, withQuote: true },
    { cat: 'constraint', label: 'Print sides', re: /\b(?:dono|both) (?:taraf|side|sides)\b|\b(?:single|double)[- ]sided\b/i, withQuote: true },
    { cat: 'constraint', label: 'Size', re: /\b(?:a[0-6]|1080p|square|story size)\b(?: size)?/i, withQuote: true },
    // last on purpose: any other "<word> page" is a page the client named. rules.js turns it into the deliverable when the clause says "make a ... page".
    { cat: 'feature', label: 'Page', re: /\b(?!(?:the|this|that|each|every|a|an|one|single|web|our|my|your|per|same|whole|entire|first|last|next|new|old|extra|separate|more|few|several|landing|home|about|contact|menu|services?|products?|pricing|full|blank|whole|another|other)\b)(?:thank[- ]you|[a-z]{3,})\s+pages?\b/i, page: true, generic: true }
  ];

  /* Things a client may say they will give (or ask you to give). */
  BR.ITEMS = {
    photos: { re: /\b(?:photos?|pictures?|images?|pics?|photographs?)\b/i, label: 'photos' },
    text: { re: /\b(?:text|content|copy|matter|write-?up|descriptions?|likhna|likhai|material)\b/i, label: 'page text' },
    logo: { re: /\blogo\b/i, label: 'the logo' },
    sketch: { re: /\b(?:sketch(?:es)?|draft|rough)\b/i, label: 'the sketch' },
    videos: { re: /\bvideos?\b/i, label: 'videos' },
    domain: { re: /\b(?:domain|hosting|server)\b/i, label: 'domain and hosting' },
    menu: { re: /\bmenu\b/i, label: 'the menu' },
    products: { re: /\bproducts?\b/i, label: 'product details' },
    script: { re: /\b(?:scripts?|screenplay)\b/i, label: 'the script' },
    audio: { re: /\b(?:songs?|music|audio|voice ?over (?:text|file))\b/i, label: 'songs or music' },
    pdf: { re: /\bpdfs?\b/i, label: 'the PDF' }
  };
  BR.OWNER_CLIENT_RE = /\b(?:hum|ham|main|mai|we|i|client|customer)\s*(?:'ll|\s+will|\s+shall)?\s*(?:(?:bhej\s*)?(?:den[ge]*|dun[ga]*|dungi)|bhej(?:enge|ungi|unga)|sambhal\s*l(?:ena|enge|unga|ungi)|karenge|provide|give|send|supply|share|write|prepare|handle|arrange|upload)\b/i;
  BR.OWNER_BUILDER_RE = /\b(?:aap(?: log)?|tum|you|developer|designer)\s*(?:'ll|\s+will|\s+shall)?\s*(?:den[ge]*|karna|karoge|karenge|likhna|likhoge|dekh\s*l(?:ena|enge|o)|sambhal\s*l(?:ena|enge|o)|provide|give|send|write|prepare|handle|make|design|arrange)\b/i;

  /* Words that show a date is a deadline. */
  BR.DEADLINE_CUE_RE = /\b(?:by|before|till|until|within|deliver(?:y|ed)?|ready|live|launch(?:ed)?|submit|tak|pehle|deadline|due|complete(?:d)?|finish(?:ed)?)\b|\bin\s+(?:\d+|one|two|three|four|five|six|seven|ten|a|an)\b|\b(?:timeline|turnaround|time ?frame)\b|\b(?:din|dino|hafte|hafta|mahine|mahina|days?|weeks?|months?)\s+(?:mein|me|ke andar|andar)\b/i;

  /* Phrases that say when the work counts as finished. */
  BR.DONE_RE = /\b(?:done|complete|completed|finished|ready|approved?|accepted?|sign[- ]?off|live)\s+(?:when|once|after|if|only)\b|\bonce\s+(?:you|i|we|the client|my team|our team)\s+(?:approve|accept|are happy|am happy)\b|\bacceptance criteria\b|\buntil\s+(?:i|you|we)\s+(?:approve|am happy|are happy)\b|\b(?:done|finished|complete|success)\s+(?:means|is when|is if)\b/i;
  BR.DONE_HI_RE = /\b(?:jab|tab) tak\b[^.!?]{0,80}\b(?:test|check|approve|approval|dekh|sahi|theek|accept)\b|\b(?:kaam|project)\s+(?:khatam|complete|poora|pura|finish|done)\s+(?:nahi|nhi)\s+(?:maana|mana|samjha)/i;

  /* Words that show something is only for now. */
  BR.FOR_NOW_RE = /\b(?:abhi|for now|right now|currently|filhal|later|baad mein|baad me|phase 2)\b/i;

  /* Periods that are not a fixed date: "end of the month" can be the 28th or the 31st. A date point that quotes one is labelled Unclear. */
  BR.FUZZY_DATE_RE = /\b(?:end|start|beginning|middle) of (?:the |this |next )?(?:week|month|year)\b|\bmonth[- ]end\b|\b(?:early|late|mid)[- ](?:next )?(?:week|month|year)\b|\bsometime\b/i;

  /* Words that say the client wants something made. Used to tell "a donation page" (the deliverable) from "a contact page" (one of the pages). */
  BR.MAKE_VERB_RE = /\b(?:banana|banani|banao|bana do|bana dena|build|create|make|design|develop)\b/i;

  /* Time words, so "for 2 weeks" is not read as a purpose such as "for a bakery". */
  BR.TIME_WORDS_RE = /\b(?:day|days|week|weeks|month|months|year|din|hafte|mahine|today|tomorrow|now|ever|example|instance)\b/i;

  /* ---------- added in v6 ---------- */
  // more ways a client says who provides something: "our photographer will send", "hamare volunteers photos bhej denge", "we already have"
  BR.OWNER_CLIENT_RE = new RegExp(BR.OWNER_CLIENT_RE.source + '|' +
    "\\b(?:our|my|hamara|hamari|hamare|mera|meri|mere)\\s+(?:team|designer|developer|photographer|volunteers?|staff|employees?|members?|students?|friends?|manager|agency|partners?)\\s+(?:[a-z]+\\s+){0,3}?(?:'ll|will\\s+|shall\\s+)?(?:(?:bhej\\s*)?(?:den[ge]*|dun[ga]*|dungi)|bhej(?:enge|ungi|unga)|karenge|provide|give|send|supply|share|write|prepare|handle|arrange|upload)\\b" + '|' +
    "\\balready\\s+(?:have|has|own|owns)\\b|\\bpehle\\s+se\\s+(?:hai|hain)\\b", 'i');

  // \"we have 3 weeks\" is a deadline
  BR.DEADLINE_CUE_RE = new RegExp(BR.DEADLINE_CUE_RE.source + '|\\b(?:last|due|final|end)\\s+date\\b|\\b(?:we|i|hum|ham)\\s+(?:only\\s+)?have\\s+(?:\\d+|one|two|three|four|five|six|seven|eight|ten|twelve)\\s*(?:days?|weeks?|months?)\\b', 'i');

  // a budget with a ceiling is still a budget: "not more than 40,000", "20 hazaar se zyada nahi"
  BR.CAP_NEG_RE = /\b(?:not\s+(?:more|above|over|higher|exceed\w*|beyond)(?:\s+than)?|no\s+more\s+than|cannot\s+exceed|can'?t\s+exceed|(?:se\s+)?(?:zyada|jyada|jyaada)\s+(?:nahi|nahin|nhi)|(?:se\s+)?upar\s+(?:nahi|nahin|nhi))\b/i;

  // "keep it as it is": a negation word here protects something, it does not exclude it
  BR.PRESERVE_RE = /\b(?:(?:do not|don'?t|dont|never)\s+(?:touch|change|modify|alter|remove|delete|replace|redesign|disturb|break|edit)|(?:mat|nahi)\s+(?:badalna|badlo|badalo|hatana|hatao|chhedna|chhedo|todna)|haath\s+(?:mat\s+)?lagana|keep\s+(?:the\s+|our\s+|my\s+|your\s+)?(?:old|existing|current|same|original)\b|(?:waisa|jaisa)\s+(?:hi\s+)?(?:hai\s+)?(?:waisa\s+)?rakhna|as\s+(?:it\s+is|they\s+are)|(?:must|should)\s+keep\s+working|chalta\s+rehna|chalte\s+rehna)\b/i;
  // phrases where a negation word is part of what the client wants (kept, not excluded)
  BR.isAffirmedNegation = function (text) {
    return BR.PRESERVE_RE.test(text) || /\b(?:bina|without|no)\s+(?:the\s+)?internet\b|\binternet\s+(?:na|nahi|nahin)\s+(?:ho|hone)\b/i.test(text);
  };

  // words that may sit in front of a deliverable and describe it ("billing app"). Everything else stays out of the quote.
  BR.MODIFIER_SKIP = /^(?:a|an|the|ek|my|our|your|their|his|her|its|this|that|these|those|some|any|new|old|big|small|large|tiny|little|chhota|chhoti|bada|badi|naya|nayi|purana|purani|apna|apni|apne|mera|meri|mere|hamara|hamari|hamare|humara|humari|humare|ye|yeh|wo|woh|koi|kuch|thoda|thodi|short|long|full|whole|complete|proper|good|best|nice|great|need|needs|needed|want|wants|wanted|make|build|create|design|develop|get|have|has|had|for|with|and|aur|ya|or|of|to|in|on|at|by|from|into|redo|redesign|rebuild|revamp|update|improve|fix|launch|start|host|about|also|just|only|please|pls|plz|second|seconds|minute|minutes|min|mins|sec|secs|day|days|week|weeks|month|months|year|years|hour|hours|first|last|next|another|other|each|every|one|two|three|four|five|six|seven|eight|nine|ten|can|could|would|should|will|shall|must|may|might|are|was|were|been|they|you|ko|ka|ki|ke|se|mein|pe|par|liye|hai|hain|hona|banani|banana|banao|chahiye|bana|dena|karna|jo|jisme|jismein|aisa|aisi|waisa|waisi|teen)$/i;
  BR.isModifierWord = function (w) {
    w = String(w).toLowerCase();
    if (BR.MODIFIER_SKIP.test(w)) return false;
    if (BR.findVague && BR.findVague(w).length) return false; // style words stay separate vague points
    return !BR.KEYWORDS.some(function (k) { return k.cat === 'constraint' && new RegExp(k.re.source, 'i').test(w); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
