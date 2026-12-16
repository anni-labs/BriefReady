/* Shared by browser and Worker. Masking is best effort. */
(function(root){
  const B=root.BR=root.BR||{};
  B.redactText=(input,terms='')=>{
    let s=String(input);
    for(const term of String(terms||'').split(/[,\n]/).map(x=>x.trim()).filter(x=>x.length>=2).slice(0,40).sort((a,b)=>b.length-a.length))
      s=s.replace(new RegExp(term.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&'),'gi'),'[PRIVATE]');
    return s.replace(/-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]+ PRIVATE KEY-----/g,'[KEY]')
     .replace(/\b(?:AIza[\w-]{20,}|sk-(?:proj-|ant-)?[\w-]{12,}|gh[pousr]_\w{15,}|github_pat_\w+|AKIA[0-9A-Z]{16}|xai-[\w-]{16,}|gsk_[\w-]{16,}|hf_[A-Za-z0-9]{16,}|npm_[A-Za-z0-9]{16,}|xox[baprs]-[\w-]{12,}|eyJ[\w-]+\.[\w-]+\.[\w-=]*)\b/g,'[KEY]')
     .replace(/(?<!\[)\b(?:client[_ -]?secret|refresh[_ -]?token|password|pwd|passcode|passwd|api[_ -]?key|access[_ -]?token|secret|token|authorization|bearer|otp)\b["']?\s*(?:is\s+|[:=]\s*)?(?:(?:basic|bearer)\s+)?(?:"[^"\n]*"|'[^'\n]*'|[^\s,;]+)/gi,'[SECRET]')
     .replace(/\b(?:aadhaar|aadhar|pan|passport|(?:user|client|customer|account|order|employee)?[ _-]?id)\b\s*(?:is\s+|[:=#-]\s*)?[\w-]{3,}/gi,'[ID]')
     .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g,'[ID]')
     .replace(/\b(?:\d{4}[ -]){3}\d{4}\b/g,'[ID]')
     .replace(/\b(?:address|residence|shipping address|home address)\s*(?:is|[:=-])?\s*[^\n;]+/gi,'[ADDRESS]')
     .replace(/\b\d+[\w/-]*\s+(?:[\w.-]+\s+){1,5}(?:road|rd|street|st|lane|avenue|ave|nagar|colony|drive)\b[^\n;]*/gi,'[ADDRESS]')
     .replace(/(?:https?|wss?|ftp|postgres(?:ql)?|mongodb(?:\+srv)?|redis|mysql):\/\/\S+|www\.\S+/gi,'[LINK]')
     .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,'[EMAIL]')
     .replace(/\+?\d[\d\s().-]{7,}\d/g,m=>m.replace(/\D/g,'').length>=10?'[PHONE]':m);
  };
})(globalThis);
