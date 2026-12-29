/* LabMaster moderation — normalisation + matching.
   Same file is loaded by the page (window.LMFilter) and by the Cloud Function (require). */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else root.LMFilter = mod;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var INVISIBLE  = /[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
  var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  var AR_DIGITS  = /[\u0660-\u0669\u06F0-\u06F9]/g;

  function normalizeArabic(input) {
    var t = String(input == null ? '' : input).normalize('NFKC');
    t = t.replace(INVISIBLE, '').replace(DIACRITICS, '');
    t = t.replace(/[\u0623\u0625\u0622\u0671\u0672\u0673]/g, '\u0627') // أ إ آ ٱ -> ا
         .replace(/[\u0649\u0626\u06CC]/g, '\u064A')                  // ى ئ ی -> ي
         .replace(/\u0624/g, '\u0648')                                // ؤ -> و
         .replace(/[\u0629\u06C0]/g, '\u0647')                        // ة ۀ -> ه
         .replace(/\u06A9/g, '\u0643')                                // ک -> ك
         .replace(/\u06AF/g, '\u062C');                               // گ -> ج
    t = t.replace(AR_DIGITS, function (d) {
      var c = d.charCodeAt(0);
      return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
    });
    t = t.replace(/[^\p{L}\p{N}]+/gu, ' ');
    return t.trim().toLowerCase();
  }

  var LEET = { '0':'o','1':'i','2':'a','3':'a','4':'a','5':'k','6':'t','7':'h','8':'g','9':'s','@':'a','$':'s','!':'i','|':'i','+':'t' };

  function normalizeLatin(input) {
    var t = String(input == null ? '' : input).toLowerCase().normalize('NFKC');
    t = t.replace(/[0-9@$!|+]/g, function (c) { return LEET[c] || ''; });
    t = t.replace(/[^a-z]+/g, ' ');
    return t.trim();
  }

  function squash(s) { return s.replace(/(.)\1+/gu, '$1'); }   // كسسسمك -> كسمك
  function unspace(s) { return s.replace(/ /g, ''); }

  /* "ك س م ك" arrives as four one-letter tokens. Join maximal runs of single
     letters so the spaced spelling can be matched without opening the door to
     substring matches inside real words ("نيكوتين" must never match "نيك"). */
  function letterRuns(tokens) {
    var runs = [], cur = '';
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].length === 1) cur += tokens[i];
      else { if (cur) runs.push(cur); cur = ''; }
    }
    if (cur) runs.push(cur);
    return runs;
  }

  function prepare(words) {
    var seen = {};
    var ar = [], latin = [], allow = [];
    (words.ar || []).forEach(function (w) {
      var n = unspace(normalizeArabic(w));
      if (n && !seen['a' + n]) { seen['a' + n] = 1; ar.push(n); }
    });
    (words.latin || []).forEach(function (w) {
      var n = unspace(normalizeLatin(w));
      if (n && !seen['l' + n]) { seen['l' + n] = 1; latin.push(n); }
    });
    (words.allow || []).forEach(function (w) {
      var n = normalizeArabic(w);
      if (n) allow.push(n);
    });
    return { ar: ar, latin: latin, allow: allow };
  }

  /* Returns the matched entry, or null. Never returns a position or a score:
     the caller must not tell the user which word matched. */
  function hit(text, prepared) {
    if (!text || !prepared) return null;

    var arText = normalizeArabic(text);
    // Clinical vocabulary is removed before matching, so "سائل منوي" never trips a slur.
    prepared.allow.forEach(function (p) { if (p) arText = arText.split(p).join(' '); });

    var tokens = arText ? arText.split(' ') : [];
    var flat = tokens.join('');
    var flatSquashed = squash(flat);
    var squashedTokens = tokens.map(squash);

    var runs = letterRuns(tokens);
    for (var i = 0; i < prepared.ar.length; i++) {
      var w = prepared.ar[i], ws = squash(w);
      if (w.length <= 4) {
        if (tokens.indexOf(w) !== -1 || squashedTokens.indexOf(ws) !== -1) return w;
        for (var r = 0; r < runs.length; r++) {
          if (runs[r].indexOf(w) !== -1 || squash(runs[r]).indexOf(ws) !== -1) return w;
        }
      } else if (flat.indexOf(w) !== -1 || flatSquashed.indexOf(ws) !== -1) {
        return w;
      }
    }

    var latinText = normalizeLatin(text);
    var latinTokens = latinText ? latinText.split(' ') : [];
    var latinFlat = latinTokens.join('');
    var latinFlatSquashed = squash(latinFlat);
    var latinSquashedTokens = latinTokens.map(squash);

    var latinRuns = letterRuns(latinTokens);
    for (var j = 0; j < prepared.latin.length; j++) {
      var lw = prepared.latin[j], ls = squash(lw);
      if (lw.length <= 4) {
        if (latinTokens.indexOf(lw) !== -1 || latinSquashedTokens.indexOf(ls) !== -1) return lw;
        for (var q = 0; q < latinRuns.length; q++) {
          if (latinRuns[q].indexOf(lw) !== -1 || squash(latinRuns[q]).indexOf(ls) !== -1) return lw;
        }
      } else if (latinFlat.indexOf(lw) !== -1 || latinFlatSquashed.indexOf(ls) !== -1) {
        return lw;
      }
    }
    return null;
  }

  return { normalizeArabic: normalizeArabic, normalizeLatin: normalizeLatin, prepare: prepare, hit: hit, squash: squash };
});
