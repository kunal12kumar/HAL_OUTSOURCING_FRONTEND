// "At least N months validity remaining" rules. The screening service only calculates them when they are
// written in digits and months, either as a tender-wide eligibility condition or as a certificate's own condition.
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, eighteen: 18, "twenty four": 24, "twenty-four": 24 };
const PERIOD = new RegExp(`\\b(\\d+|${Object.keys(WORDS).join("|")})\\s*(?:\\(\\s*\\w+\\s*\\)\\s*)?(month|year)s?\\b`, "i");

export const MONTHS_CONDITION = /\d+\s*(?:\(\d+\)\s*)?months?/i;
// A condition that says nothing but "N months validity", so it is safe to replace with a new figure.
export const ONLY_MONTHS = /^\s*(?:at least|minimum(?: of)?)?\s*\d+\s*months?\s*(?:of )?validity(?: remaining)?\s*\.?\s*$/i;

export function monthsIn(text) {
  const found = /valid|remain|expir/i.test(text ?? "") && !/\b(?:issue\b|issuance|issued\s+(?!by\b)|obtain|award)/i.test(text) && PERIOD.exec(text);
  if (!found) return null;
  const count = WORDS[found[1].toLowerCase()] ?? Number(found[1]);
  return found[2].toLowerCase() === "year" ? count * 12 : count;
}

export const validMonths = (value) => /^\d+$/.test(String(value)) && Number(value) >= 1 && Number(value) <= 120;

export const monthsText = (months) => `At least ${Number(months)} months validity remaining`;
