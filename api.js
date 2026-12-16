/* api.js - the optional AI step in the browser.
   Owner: Member 3 (AI connection and questions).

   The flow when "Use AI" is ticked:
     1. Code splits the request into clauses and hides phone numbers, emails and links (rules.js).
     2. Only the hidden-details clauses are sent to our serverless function (worker.js), which asks Gemini.
     3. The reply goes through the same checks as every other point (validator.js): format, exact quotes, negation, labels.
     4. Code adds its own vague-word flags, so a word the AI forgot is still flagged.
     5. If anything fails, local rules mode runs instead. The page never ends up empty. */
(function (root) {
  var BR = root.BR = root.BR || {};
  var AI = BR.AI = {};

  var CALL_TIMEOUT_MS = 30000;

  AI.NOTES = {
    daily_quota:'Daily AI quota reached — can\'t connect to AI, so this report is based on local rules instead.',
    configuration:'AI server requires configuration — can\'t connect to AI, so this report is based on local rules instead.',
    not_configured_fallback:'Can\'t connect to AI (no AI server endpoint configured) — this report is based on local rules instead.',
    challenge:'AI verification failed — this report is based on local rules instead.',
    timeout: 'Can\'t connect to AI (request timed out) — this report is based on local rules instead.',
    busy: 'AI service is busy right now — can\'t connect to AI, so this report is based on local rules instead.',
    key_rejected: 'AI server could not authenticate its key — this report is based on local rules instead.',
    no_key: 'AI server has no API key configured — can\'t connect to AI, so this report is based on local rules instead.',
    origin_not_allowed: 'AI server rejected this origin — can\'t connect to AI, so this report is based on local rules instead.',
    slow_down: 'Too many requests in a minute — this report is based on local rules instead. Wait before retrying AI.',
    network: 'Can\'t connect to AI (AI could not be reached) — this report is based on local rules instead.',
    bad_format: 'The AI reply was not in the right format — this report is based on local rules instead.',
    nothing_usable: 'Nothing the AI said passed the quote & meaning checks — this report is based on local rules instead.',
    default: 'Can\'t connect to AI — this report is based on local rules instead.'
  };

  AI.configured = function () {
    if (!BR.CONFIG || typeof BR.CONFIG.workerUrl !== 'string' || !BR.CONFIG.workerUrl.trim()) return false;
    try {
      var u = new URL(BR.CONFIG.workerUrl.trim());
      return u.protocol === 'https:' && !u.username && !u.password && !!u.hostname;
    } catch (e) { return false; }
  };
  AI.requested = function () {
    var box = root.document && root.document.getElementById('use-ai');
    var intake = root.document && root.document.getElementById('intake-use-ai');
    return !!((box && box.checked) || (intake && intake.checked));
  };
  AI.enabled = function () {
    return AI.requested() && AI.configured();
  };

  let current;
  AI.cancel=()=>{if(current) current.abort();current=null;};
  function post(url, payload) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    AI.cancel(); current=ctl;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CALL_TIMEOUT_MS);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined, redirect:'error', cache: 'no-store', credentials: 'omit' })
      .then(function (res) {
        return res.json().then(function (d) { return d; }, function () { return { ok: false, error: 'bad_format' }; })
          .then(function (d) { d = d || {}; d.httpStatus = res.status; return d; });
      })
      .then(function (d) { clearTimeout(timer); return d; }, function (e) { clearTimeout(timer); throw { error: ctl && ctl.signal.aborted ? 'timeout' : 'network', cause: e }; });
  }

  // Keep all independent rules until both paths have been validated.
  AI.mergeCodeFlags = (aiPoints,clauses)=>BR.localPoints(clauses).concat(aiPoints);
  function clean(points) {
    return points.map(function (p) { return { clause: p.clause, category: p.category, meaning: p.meaning, quotes: p.quotes.slice(), source: p.source, group: p.group, item:p.item, unsent:p.unsent, offset:p.offset, web:p.web }; });
  }

  /* Turns an AI reply (already received) into a review. Used by the page and by the tests. */
  AI.reviewFromReply = function (text, clauses, replyText, model, sent) {
    var parsed = BR.parseAiReply(replyText);
    if (!parsed.ok) return { error: 'bad_format', detail: parsed.error };
    if(sent)for(const p of parsed.points)if(!sent[p.clause-1]?.text.includes(p.quotes[0]))p.unsent=true;
    var merged = AI.mergeCodeFlags(parsed.points, clauses);
    // Validation merges points in place. Persist only the original independent inputs.
    var candidates = clean(merged);
    var review = BR.review(text, merged);
    var fromAi = review.rejected.filter(function (r) { return r.point.source === 'ai'; }).length;
    var keptAi = parsed.points.length - fromAi;
    if (!keptAi) { review.mode='rules'; review.note=AI.NOTES.nothing_usable; }
    review.aiRaw = candidates;
    review.aiModel = model || '';
    review.aiStats = { proposed: parsed.points.length, kept:keptAi, unsupported:review.points.filter(p=>p.unverified).length, rejected: fromAi };
    return { review: review };
  };

  AI.payload=(text,terms='',token='')=>{
    // Redact before splitting so secrets spanning delimiters stay masked.
    const clauses=BR.splitClauses(BR.redactText(text,terms)).map(c=>({text:c.redacted}));
    return JSON.stringify(token?{clauses,challenge:token}:{clauses});
  };
  let token='',consent='';
  const get=id=>root.document && root.document.getElementById(id);
  const preview=()=>AI.payload(get('request')?.value||'',get('sensitive')?.value||'',token);
  AI.connection = { status: 'local-only', label: 'Local-only (AI optional · off by default)' };
  AI.verifyConnection = async function () {
    if (!AI.configured()) {
      AI.connection = { status: 'local-only', label: 'Local-only (no AI server configured)' };
      AI.updateBadges();
      return AI.connection;
    }
    AI.connection = { status: 'checking', label: 'Checking Worker…' };
    AI.updateBadges();
    try {
      const res = await fetch(BR.CONFIG.workerUrl, { method: 'GET', cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000) });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok === true && data.configured === true) {
        AI.connection = { status: 'connected', label: 'Worker verified (opt-in)', challenge: !!data.challenge };
      } else if (res.ok && data && data.ok === true) {
        AI.connection = { status: 'misconfigured', label: 'Worker reachable · Gemini key/quota unconfigured' };
      } else {
        AI.connection = { status: 'unreachable', label: 'Can\'t connect to AI · using local rules (' + res.status + ')' };
      }
    } catch {
      AI.connection = { status: 'unreachable', label: 'Can\'t connect to AI · using local rules' };
    }
    AI.updateBadges();
    return AI.connection;
  };
  AI.updateBadges = function () {
    const pill = get('ws-ai-pill');
    const detail = get('ai-health-detail');
    const c = AI.configured() ? (AI.connection.status === 'local-only' ? { status: 'unverified', label: 'Worker URL set · unverified (click Verify)' } : AI.connection) : { status: 'local-only', label: 'Local-only (AI optional)' };
    if (pill) { pill.textContent = AI.enabled() ? 'AI opt-in active · ' + c.label : c.label; pill.setAttribute('data-state', c.status); }
    if (detail) detail.textContent = c.label;
  };
  AI.refresh=()=>{
    consent='';
    const req=AI.requested(),cfg=AI.configured();
    const con=get('consent'),icon=get('intake-consent'),pp=get('preview-panel'),pl=get('payload'),ep=get('endpoint');
    const ipp=get('intake-preview-box'),ipl=get('intake-ai-preview'),icr=get('intake-consent-row'),ist=get('intake-ai-status'),st=get('ai-status');
    if(con)con.checked=false;
    if(icon)icon.checked=false;
    if(pp)pp.hidden=!AI.enabled();
    if(pl)pl.textContent=AI.enabled()?preview():'';
    if(ipp)ipp.hidden=!req;
    if(ipl)ipl.textContent=req?preview():'';
    if(icr)icr.hidden=!(req&&cfg);
    if(ep)ep.textContent=BR.CONFIG.workerUrl||'Not configured (runs 100% locally in your browser)';
    const statusMsg=req
      ?(cfg
        ?'Optional Gemini mode selected. Review & approve the masked JSON payload below before analysing.'
        :'No AI server endpoint is connected right now. Analysing will automatically generate the report from local rules and notify you.')
      :(cfg
        ?'AI is optional and off (Local rules mode). Check above to enable Gemini suggestions.'
        :'Local rules mode is active (AI is optional and off by default; falls back here automatically if AI cannot connect).');
    if(ist)ist.textContent=statusMsg;
    if(st)st.textContent=statusMsg;
    AI.updateBadges();
  };
  AI.allowed=()=>!AI.enabled()||!!consent && consent===preview() && (!BR.CONFIG.turnstileSiteKey||!!token);
  BR.reviewHook=async text=>{
    AI.cancel();
    const local=code=>Object.assign(BR.review(text),{note:AI.NOTES[code]||AI.NOTES.default});
    if(AI.requested() && !AI.configured())return local('not_configured_fallback');
    if(!AI.enabled() || !AI.allowed() || (get('request')&&get('request').value!==text))return BR.review(text);
    const payload=JSON.parse(consent);
    token='';AI.refresh();
    if(root.turnstile)root.turnstile.reset();
    const clauses=BR.splitClauses(text);
    try{
      const data=await post(BR.CONFIG.workerUrl,payload);
      const result=data.httpStatus===200&&data.ok&&typeof data.reply==='string'?
        AI.reviewFromReply(text,clauses,data.reply,data.model,payload.clauses):{error:data.error||'bad_format'};
      const r=result.review||local(result.error);
      r.sent=[JSON.stringify(payload.clauses)];return r;
    }catch(e){return local(e.error);}
  };
  AI.init=()=>{
    const box=get('use-ai'),intakeBox=get('intake-use-ai'),con=get('consent'),icon=get('intake-consent');
    if(!box&&!intakeBox)return;
    if(box){box.checked=false;box.disabled=false;}
    if(intakeBox){intakeBox.checked=false;intakeBox.disabled=false;}
    const syncBoxes=(src,dst)=>{if(dst)dst.checked=!!src.checked;AI.refresh();};
    if(box){box.addEventListener('change',()=>syncBoxes(box,intakeBox));box.addEventListener('input',()=>syncBoxes(box,intakeBox));}
    if(intakeBox){intakeBox.addEventListener('change',()=>syncBoxes(intakeBox,box));intakeBox.addEventListener('input',()=>syncBoxes(intakeBox,box));}
    for(const id of ['request','sensitive']){const n=get(id);if(n)n.addEventListener('input',AI.refresh);}
    const syncConsent=(src,dst)=>{
      if(dst)dst.checked=!!src.checked;
      consent=src.checked?preview():'';
    };
    if(con)con.onchange=()=>syncConsent(con,icon);
    if(icon)icon.onchange=()=>syncConsent(icon,con);
    const chk=get('check-ai-health');if(chk)chk.onclick=AI.verifyConnection;
    if(BR.CONFIG.turnstileSiteKey){
      get('challenge').hidden=false;
      get('challenge').onclick=()=>{
        const script=document.createElement('script');
        script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload=()=>root.turnstile.render('#widget',{sitekey:BR.CONFIG.turnstileSiteKey,
          callback:t=>{token=t;AI.refresh();},'expired-callback':()=>{token='';AI.refresh();}});
        script.onerror=()=>{const st=get('ai-status');if(st)st.textContent='Verification unavailable. Switch off AI to continue.';};
        document.head.append(script);get('challenge').disabled=true;
      };
    }
    AI.refresh();
  };
  if(root.document)document.addEventListener('DOMContentLoaded',AI.init);
})(globalThis);
