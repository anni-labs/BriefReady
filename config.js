/* config.js - the one line you change after you create the serverless function.
   Owner: Member 3.
   Leave workerUrl empty and the site runs in local rules mode only (no AI).
   After the Cloudflare Worker is live, paste its address between the quotes, for example
   workerUrl: 'https://briefready-proxy.yourname.workers.dev'
   The address is public on purpose. The Gemini key is NOT here and must never be. */
(function (root) {
  var BR = root.BR = root.BR || {};
  BR.CONFIG = {
    workerUrl: 'https://briefready-proxy.anuragpatil036.workers.dev'
  };
})(typeof window !== 'undefined' ? window : globalThis);
