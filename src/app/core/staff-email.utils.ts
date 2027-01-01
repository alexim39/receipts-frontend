/**
 * Preview for auto-generated staff login emails.
 * Mirrors backend/utils/staffEmail.js so the Add staff form can preview the address before saving;
 * the backend builds the final value (and adds a numeric suffix if already taken).
 *
 * Format: <first>.<branch>@<business>.receipts.online  (e.g. ada.lekki@visualprints.receipts.online)
 */
const FIRST_NAME_MAX = 12;
const BRANCH_SLUG_MAX = 14;
const BUSINESS_SLUG_MAX = 20;
const SUFFIX_DOMAIN = 'receipts.online';

const BRANCH_STOP_WORDS = new Set([
  'branch',
  'office',
  'shop',
  'store',
  'outlet',
  'hq',
  'headquarters',
  'main',
  'the',
  'and',
  'of',
]);

const BUSINESS_STOP_WORDS = new Set([
  'ltd',
  'limited',
  'plc',
  'inc',
  'incorporated',
  'llc',
  'co',
  'company',
  'nigeria',
  'ng',
  'the',
  'and',
  'of',
]);

function tokenize(value: string | null | undefined): string[] {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function slugTokens(value: string | null | undefined, stopWords: Set<string>, maxLen: number, maxWords = 2): string {
  const tokens = tokenize(value);
  const meaningful = tokens.filter((token) => !stopWords.has(token));
  const chosen = (meaningful.length ? meaningful : tokens).slice(0, maxWords).join('');
  return chosen.slice(0, maxLen);
}

export function buildStaffEmailPreview(
  fullName: string | null | undefined,
  branchName: string | null | undefined,
  businessName: string | null | undefined
): string {
  const nameTokens = tokenize(fullName);
  const first = (nameTokens[0] || 'staff').slice(0, FIRST_NAME_MAX);
  const branch = slugTokens(branchName, BRANCH_STOP_WORDS, BRANCH_SLUG_MAX);
  const business = slugTokens(businessName, BUSINESS_STOP_WORDS, BUSINESS_SLUG_MAX);

  const local = branch ? `${first}.${branch}` : first;
  const domain = business ? `${business}.${SUFFIX_DOMAIN}` : `staff.${SUFFIX_DOMAIN}`;
  return `${local}@${domain}`;
}
