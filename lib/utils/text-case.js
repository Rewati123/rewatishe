// lib/utils/text-case.js
// Utilities to convert text to Title Case (for headings) and Sentence Case (for body)

const SMALL_WORDS = new Set([
  'a','an','and','as','at','but','by','for','in','nor','of','on','or','per','the','to','vs','via'
]);

const BRAND_WHITELIST = new Set([
  'SHE','SHEPAY','SHECONOMY','INR','USD','EU','AI','GST'
]);

function isAllCaps(word) {
  const letters = word.replace(/[^A-Za-z]/g, '');
  return letters.length > 1 && letters === letters.toUpperCase();
}

function hasInternalUppercase(word) {
  // Preserve branded and camel/mixed case words (e.g., SHEPay, iPhone)
  return /[A-Z].*[A-Z]/.test(word) || /[a-z][A-Z]/.test(word);
}

function isLikelyAcronym(word) {
  const core = word.replace(/[^A-Za-z0-9]/g, '');
  if (BRAND_WHITELIST.has(core)) return true;
  // Only treat short (<=4) all-caps tokens as acronyms; longer ones get normalized
  return /^[A-Z0-9]{2,4}$/.test(core);
}

function isUrlLike(token) {
  return /^(https?:\/\/|www\.|[\w.+-]+@|#|@)/i.test(token);
}

function capitalize(word) {
  if (word.length === 0) return word;
  const first = word.charAt(0).toUpperCase();
  const rest = word.slice(1).toLowerCase();
  return first + rest;
}

function titleCaseWord(word, isFirst, isLast) {
  if (isUrlLike(word)) return word;
  if (hasInternalUppercase(word)) return word; // preserve brand/mixed case

  // Handle hyphenated words individually
  if (word.includes('-')) {
    return word
      .split('-')
      .map((part, idx, arr) => titleCaseWord(part, isFirst && idx === 0, isLast && idx === arr.length - 1))
      .join('-');
  }

  // Normalize long ALL-CAPS words to Title Case unless whitelisted/acronym
  if (isAllCaps(word) && !isLikelyAcronym(word)) {
    const lowered = word.toLowerCase();
    const match = lowered.match(/(^[\("'\[{]*)(.*?)([\)"'\]}.,:;!?]*)$/);
    if (match) {
      const [, lead, core, trail] = match;
      return lead + capitalize(core) + trail;
    }
    return capitalize(lowered);
  }

  const clean = word.toLowerCase();
  if (!isFirst && !isLast && SMALL_WORDS.has(clean)) {
    return clean;
  }

  // Keep leading/trailing punctuation
  const match = clean.match(/(^[\("'\[{]*)(.*?)([\)"'\]}.,:;!?]*)$/);
  if (match) {
    const [, lead, core, trail] = match;
    return lead + capitalize(core) + trail;
  }

  return capitalize(clean);
}

export function toTitleCase(input) {
  if (!input || typeof input !== 'string') return input;
  const tokens = input.split(/\s+/);
  const lastIdx = tokens.length - 1;
  return tokens
    .map((tok, idx) => titleCaseWord(tok, idx === 0, idx === lastIdx))
    .join(' ');
}

function titleCaseWordStrict(word, isFirst, isLast) {
  if (isUrlLike(word)) return word;
  
  // Handle hyphenated words individually
  if (word.includes('-')) {
    return word
      .split('-')
      .map((part, idx, arr) => titleCaseWordStrict(part, isFirst && idx === 0, isLast && idx === arr.length - 1))
      .join('-');
  }
  
  const coreOnly = word.replace(/[^A-Za-z0-9]/g, '');
  if (BRAND_WHITELIST.has(coreOnly)) return word; // only whitelist stays as-is

  // Force all words to lowercase first, then capitalize properly
  const clean = word.toLowerCase();
  if (!isFirst && !isLast && SMALL_WORDS.has(clean)) {
    return clean;
  }
  const match = clean.match(/(^[\("'\[{]*)(.*?)([\)"'\]}.,:;!?]*)$/);
  if (match) {
    const [, lead, core, trail] = match;
    return lead + capitalize(core) + trail;
  }
  return capitalize(clean);
}

export function toTitleCaseStrict(input) {
  if (!input || typeof input !== 'string') return input;
  const tokens = input.split(/\s+/);
  const lastIdx = tokens.length - 1;
  return tokens
    .map((tok, idx) => titleCaseWordStrict(tok, idx === 0, idx === lastIdx))
    .join(' ');
}

function majorityUppercase(str) {
  const letters = str.replace(/[^A-Za-z]/g, '');
  if (letters.length < 4) return false;
  const upper = letters.split('').filter(c => c === c.toUpperCase()).length;
  return upper / letters.length >= 0.7;
}

export function toSentenceCase(input) {
  if (!input || typeof input !== 'string') return input;
  const trimmed = input.trim();
  if (!trimmed) return input;

  // If string is shouting (ALL CAPS) or mostly uppercase, normalize to lower then capitalize first letter
  if (majorityUppercase(trimmed)) {
    const lowered = trimmed.toLowerCase();
    return lowered.charAt(0).toUpperCase() + lowered.slice(1);
  }

  // Otherwise, just ensure first letter is uppercase, leave rest as-is to avoid harming proper nouns
  let made = false;
  const chars = Array.from(trimmed);
  for (let i = 0; i < chars.length; i++) {
    if (/[A-Za-z]/.test(chars[i])) {
      chars[i] = chars[i].toUpperCase();
      made = true;
      break;
    }
  }
  return made ? chars.join('') : input;
}
