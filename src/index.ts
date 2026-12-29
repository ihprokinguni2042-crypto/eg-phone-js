/**
 * eg-phone-js — clean, validate, format and mask Egyptian mobile numbers.
 *
 * Zero runtime dependencies. Works in Node.js (>= 18) and browsers,
 * as ESM or CommonJS, with full TypeScript types.
 *
 * An Egyptian mobile number in national format is 11 digits:
 * `01` + one of `0 | 1 | 2 | 5` + 8 digits, e.g. `01012345678`.
 * In E.164 format the trunk `0` is dropped and the country code
 * `+20` is prepended: `+201012345678`.
 *
 * @example
 * ```ts
 * import { parseEgyptianMobile, toE164, maskEgyptianMobile } from '@mohmad-dev/eg-phone-js';
 *
 * parseEgyptianMobile('+20 101-234-5678');
 * // {
 * //   national: '01012345678',
 * //   e164: '+201012345678',
 * //   prefix: '010',
 * //   operator: { code: 'vodafone', name: 'Vodafone Egypt', prefix: '010' },
 * //   ...
 * // }
 *
 * toE164('0101 234 5678');        // '+201012345678'
 * maskEgyptianMobile('01012345678'); // '0101****678'
 * ```
 */

/** Mobile prefixes currently allocated in Egypt. */
export type EgyptianMobilePrefix = '010' | '011' | '012' | '015';

/** Short machine-readable code of an Egyptian mobile operator. */
export type EgyptianOperatorCode = 'vodafone' | 'etisalat' | 'orange' | 'we';

/** An Egyptian mobile operator, as identified by number prefix. */
export interface EgyptianOperator {
  /** Short machine-readable code, e.g. `'vodafone'`. */
  readonly code: EgyptianOperatorCode;
  /** Display name, e.g. `'Vodafone Egypt'`. */
  readonly name: string;
  /** The national prefix allocated to this operator, e.g. `'010'`. */
  readonly prefix: EgyptianMobilePrefix;
}

/**
 * Warning that applies to every prefix-based operator lookup.
 *
 * Egypt has mobile number portability (MNP): subscribers can move to a
 * different operator while keeping their number. The prefix therefore
 * identifies only the operator the number was *originally allocated to*,
 * not necessarily the operator serving it today. Never use the prefix
 * alone for billing, routing or "on-net" decisions.
 */
export const PORTABILITY_WARNING =
  'Prefix identifies the operator the number was originally allocated to. ' +
  'Because of mobile number portability in Egypt, the subscriber may have ' +
  'moved to a different operator while keeping the number.';

/**
 * Operators by national prefix.
 *
 * - `010` — Vodafone Egypt
 * - `011` — Etisalat Egypt (e& Egypt)
 * - `012` — Orange Egypt
 * - `015` — WE (Telecom Egypt)
 *
 * Remember {@link PORTABILITY_WARNING}: this is the *original* operator.
 */
export const EGYPTIAN_OPERATORS: Readonly<
  Record<EgyptianMobilePrefix, EgyptianOperator>
> = Object.freeze({
  '010': Object.freeze({ code: 'vodafone', name: 'Vodafone Egypt', prefix: '010' }),
  '011': Object.freeze({ code: 'etisalat', name: 'Etisalat Egypt', prefix: '011' }),
  '012': Object.freeze({ code: 'orange', name: 'Orange Egypt', prefix: '012' }),
  '015': Object.freeze({ code: 'we', name: 'WE', prefix: '015' }),
});

/** All valid Egyptian mobile prefixes. */
export const EGYPTIAN_MOBILE_PREFIXES: readonly EgyptianMobilePrefix[] =
  Object.freeze(['010', '011', '012', '015']);

/** Egypt's country calling code, without the leading `+`. */
export const EGYPT_COUNTRY_CODE = '20';

/** A successfully parsed Egyptian mobile number. */
export interface ParsedEgyptianMobile {
  /** National format, 11 digits: `'01012345678'`. */
  readonly national: string;
  /** National format grouped for display: `'0101 234 5678'`. */
  readonly nationalFormatted: string;
  /** E.164 format: `'+201012345678'`. */
  readonly e164: string;
  /** International format grouped for display: `'+20 101 234 5678'`. */
  readonly internationalFormatted: string;
  /** International direct-dialling format: `'00201012345678'`. */
  readonly idd: string;
  /** National prefix: `'010' | '011' | '012' | '015'`. */
  readonly prefix: EgyptianMobilePrefix;
  /** The 8 digits after the prefix, e.g. `'12345678'` for `01012345678`. */
  readonly subscriberNumber: string;
  /**
   * Operator the prefix was originally allocated to.
   * See {@link PORTABILITY_WARNING} — the number may have been ported.
   */
  readonly operator: EgyptianOperator;
  /** Always {@link PORTABILITY_WARNING}; kept on the result so it is hard to miss. */
  readonly portabilityWarning: string;
}

/** Why a value is not a valid Egyptian mobile number. */
export type EgyptianMobileInvalidReason =
  /** Input was not a string. */
  | 'not-a-string'
  /** Input was empty or only whitespace/separators. */
  | 'empty'
  /** Input contained letters or other unsupported characters. */
  | 'invalid-characters'
  /** Input carried a country code other than Egypt's `+20` / `0020`. */
  | 'unsupported-country-code'
  /** Input looks like an Egyptian landline (e.g. Cairo `02…`), not a mobile. */
  | 'not-a-mobile'
  /** Digit count does not match any accepted form. */
  | 'invalid-length'
  /** Prefix is not one of `010`, `011`, `012`, `015`. */
  | 'invalid-prefix';

/** Result of {@link validateEgyptianMobile}. */
export type EgyptianMobileValidation =
  | { readonly valid: true; readonly value: ParsedEgyptianMobile }
  | {
      readonly valid: false;
      readonly reason: EgyptianMobileInvalidReason;
      readonly message: string;
    };

/** Display styles accepted by {@link formatEgyptianMobile}. */
export type EgyptianMobileFormat =
  /** `'0101 234 5678'` */
  | 'national'
  /** `'01012345678'` */
  | 'national-compact'
  /** `'+20 101 234 5678'` */
  | 'international'
  /** `'+201012345678'` (E.164) */
  | 'e164'
  /** `'00201012345678'` */
  | 'idd';

/** Options for {@link maskEgyptianMobile}. */
export interface MaskOptions {
  /** Digits kept visible at the start of the national number. Default `4`. */
  readonly visibleStart?: number;
  /** Digits kept visible at the end of the national number. Default `3`. */
  readonly visibleEnd?: number;
  /** Single character used for masking. Default `'*'`. */
  readonly maskChar?: string;
  /**
   * Which form to mask. `'national'` (default) masks `01012345678`;
   * `'e164'` masks the digits of `+201012345678` and keeps the `+`.
   */
  readonly style?: 'national' | 'e164';
}

const NATIONAL_PATTERN = /^01[0125]\d{8}$/;
// Spaces (incl. NBSP and other Unicode spaces), dashes, dots and parentheses
// are treated as visual separators and removed before parsing.
const SEPARATOR_PATTERN = /[\s\-().]/g;

/**
 * Convert Arabic-Indic (`٠١٢٣…`), Eastern Arabic (`۰۱۲۳…`) and full-width
 * (`０１２３…`) digits to ASCII digits. Other characters are left untouched.
 *
 * @example
 * ```ts
 * normalizeDigits('٠١٠١٢٣٤٥٦٧٨'); // '01012345678'
 * ```
 */
export function normalizeDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const zero =
      code >= 0xff10 ? 0xff10 : code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - zero);
  });
}

function invalid(
  reason: EgyptianMobileInvalidReason,
  message: string,
): EgyptianMobileValidation {
  return { valid: false, reason, message };
}

/**
 * Validate a value as an Egyptian mobile number, with a machine-readable
 * reason when it is not one. Useful for form validation messages.
 *
 * Accepted input forms (separators — spaces, dashes, dots, parentheses —
 * and Arabic-Indic digits are allowed anywhere):
 *
 * | Form | Example |
 * | --- | --- |
 * | National | `01012345678` |
 * | E.164 | `+201012345678` |
 * | IDD | `00201012345678` |
 * | Bare country code | `201012345678` |
 * | Trunk in parentheses | `+20 (0)101 234 5678` |
 * | No trunk zero | `1012345678` |
 *
 * @example
 * ```ts
 * validateEgyptianMobile('0101 234 5678').valid; // true
 * validateEgyptianMobile('0212345678');
 * // { valid: false, reason: 'not-a-mobile', message: '…' }
 * ```
 */
export function validateEgyptianMobile(
  input: unknown,
): EgyptianMobileValidation {
  if (typeof input !== 'string') {
    return invalid('not-a-string', 'Phone number must be a string.');
  }

  const cleaned = normalizeDigits(input).trim().replace(SEPARATOR_PATTERN, '');
  if (cleaned === '' || cleaned === '+') {
    return invalid('empty', 'Phone number is empty.');
  }
  if (!/^\+?\d+$/.test(cleaned)) {
    return invalid(
      'invalid-characters',
      'Phone number may only contain digits, an optional leading +, and separators (spaces, dashes, dots, parentheses).',
    );
  }

  const hasPlus = cleaned.startsWith('+');
  const digits = hasPlus ? cleaned.slice(1) : cleaned;

  // Reduce every accepted form to a candidate national number.
  let candidate: string;
  if (hasPlus || digits.startsWith('00')) {
    const rest = hasPlus ? digits : digits.slice(2);
    if (!rest.startsWith(EGYPT_COUNTRY_CODE)) {
      return invalid(
        'unsupported-country-code',
        'Only Egyptian numbers (+20 / 0020) are supported.',
      );
    }
    const subscriber = rest.slice(EGYPT_COUNTRY_CODE.length);
    // Tolerate the trunk 0 written after the country code: +20 (0)101…
    candidate = '0' + (subscriber.startsWith('0') ? subscriber.slice(1) : subscriber);
  } else if (digits.length === 12 && digits.startsWith(EGYPT_COUNTRY_CODE)) {
    candidate = '0' + digits.slice(EGYPT_COUNTRY_CODE.length);
  } else if (digits.length === 10 && digits.startsWith('1')) {
    candidate = '0' + digits;
  } else {
    candidate = digits;
  }

  if (candidate.startsWith('0') && candidate.length > 1 && candidate[1] !== '1') {
    return invalid(
      'not-a-mobile',
      'This looks like an Egyptian landline, not a mobile number.',
    );
  }
  if (candidate.length !== 11) {
    return invalid(
      'invalid-length',
      `Egyptian mobile numbers are 11 digits in national format (01xxxxxxxxx); got ${candidate.length} digits.`,
    );
  }
  if (!NATIONAL_PATTERN.test(candidate)) {
    return invalid(
      'invalid-prefix',
      `Egyptian mobile numbers start with ${EGYPTIAN_MOBILE_PREFIXES.join(', ')}.`,
    );
  }

  const prefix = candidate.slice(0, 3) as EgyptianMobilePrefix;
  const operator = EGYPTIAN_OPERATORS[prefix];
  const e164 = `+${EGYPT_COUNTRY_CODE}${candidate.slice(1)}`;

  return {
    valid: true,
    value: {
      national: candidate,
      nationalFormatted: `${candidate.slice(0, 4)} ${candidate.slice(4, 7)} ${candidate.slice(7)}`,
      e164,
      internationalFormatted: `+${EGYPT_COUNTRY_CODE} ${candidate.slice(1, 4)} ${candidate.slice(4, 7)} ${candidate.slice(7)}`,
      idd: `00${EGYPT_COUNTRY_CODE}${candidate.slice(1)}`,
      prefix,
      subscriberNumber: candidate.slice(3),
      operator,
      portabilityWarning: PORTABILITY_WARNING,
    },
  };
}

/**
 * Parse an Egyptian mobile number into all its useful forms,
 * or return `null` when the input is not a valid one.
 *
 * @example
 * ```ts
 * parseEgyptianMobile('0020 111-234-5678')?.operator.name; // 'Etisalat Egypt'
 * parseEgyptianMobile('01312345678'); // null — 013 is not allocated
 * ```
 */
export function parseEgyptianMobile(
  input: unknown,
): ParsedEgyptianMobile | null {
  const result = validateEgyptianMobile(input);
  return result.valid ? result.value : null;
}

/**
 * Whether the value is a valid Egyptian mobile number in any accepted form.
 *
 * @example
 * ```ts
 * isValidEgyptianMobile('+20 151 234 5678'); // true
 * isValidEgyptianMobile('0151234567');       // false — too short
 * ```
 */
export function isValidEgyptianMobile(input: unknown): boolean {
  return validateEgyptianMobile(input).valid;
}

/**
 * Clean an Egyptian mobile number down to its canonical national form
 * (`01xxxxxxxxx`), or return `null` when invalid. Ideal before storing
 * a number in a database so duplicates compare equal.
 *
 * @example
 * ```ts
 * normalizeEgyptianMobile('+20 (0)101-234-5678'); // '01012345678'
 * normalizeEgyptianMobile('not a number');        // null
 * ```
 */
export function normalizeEgyptianMobile(input: unknown): string | null {
  return parseEgyptianMobile(input)?.national ?? null;
}

/** Alias of {@link normalizeEgyptianMobile}. */
export const cleanEgyptianMobile = normalizeEgyptianMobile;

/**
 * Convert to E.164 (`+201012345678`), or return `null` when invalid.
 * This is the form SMS/WhatsApp providers such as Twilio expect.
 */
export function toE164(input: unknown): string | null {
  return parseEgyptianMobile(input)?.e164 ?? null;
}

/**
 * Find unique Egyptian mobiles in free text, in first-seen E.164 order.
 * Non-string input and text with no matches return an empty array.
 *
 * @example
 * ```ts
 * extractEgyptianMobiles('Call 01012345678 or +20 101 234 5678');
 * // ['+201012345678']
 * ```
 */
export function extractEgyptianMobiles(text: unknown): string[] {
  if (typeof text !== 'string') return [];

  // Keep the carrier digits together so a list marker like "1." cannot start a number.
  // Allow visual separators within a line, but never start or end inside a digit run.
  const candidates =
    /(?<![+\p{Nd}])(?:(?:\+20|0020)[\p{Zs}\t().-]*)?(?:0[\p{Zs}\t().-]*|20)?1\d(?:[\p{Zs}\t().-]*\d){8}(?!\p{Nd})/gu;
  const numbers = new Set<string>();
  for (const [candidate] of normalizeDigits(text).matchAll(candidates)) {
    const number = toE164(candidate);
    if (number !== null) numbers.add(number);
  }
  return [...numbers];
}

/**
 * Build a WhatsApp chat link for an Egyptian mobile number.
 * Returns `null` for invalid numbers. Pass plain text, not a pre-encoded message.
 *
 * @example
 * toWhatsAppLink('0101 234 5678', 'Hello there');
 * // 'https://wa.me/201012345678?text=Hello%20there'
 */
export function toWhatsAppLink(input: unknown, text?: string): string | null {
  const number = toE164(input);
  if (number === null) return null;
  const link = `https://wa.me/${number.slice(1)}`;
  return text ? `${link}?text=${encodeURIComponent(text)}` : link;
}

/**
 * Convert to national format (`01012345678`), or return `null` when invalid.
 */
export function toNational(input: unknown): string | null {
  return parseEgyptianMobile(input)?.national ?? null;
}

/**
 * Format a valid Egyptian mobile number for display,
 * or return `null` when the input is invalid.
 *
 * @example
 * ```ts
 * formatEgyptianMobile('01012345678');                  // '0101 234 5678'
 * formatEgyptianMobile('01012345678', 'international'); // '+20 101 234 5678'
 * formatEgyptianMobile('01012345678', 'e164');          // '+201012345678'
 * ```
 */
export function formatEgyptianMobile(
  input: unknown,
  style: EgyptianMobileFormat = 'national',
): string | null {
  const parsed = parseEgyptianMobile(input);
  if (!parsed) return null;
  switch (style) {
    case 'national':
      return parsed.nationalFormatted;
    case 'national-compact':
      return parsed.national;
    case 'international':
      return parsed.internationalFormatted;
    case 'e164':
      return parsed.e164;
    case 'idd':
      return parsed.idd;
  }
}

/**
 * Detect the operator a number's prefix was originally allocated to.
 *
 * ⚠️ Egypt has mobile number portability — see {@link PORTABILITY_WARNING}.
 * The result includes that warning; do not treat the prefix as proof of
 * the subscriber's current operator.
 *
 * @example
 * ```ts
 * getOperator('01212345678');
 * // { code: 'orange', name: 'Orange Egypt', prefix: '012',
 * //   portabilityWarning: 'Prefix identifies the operator…' }
 * ```
 */
export function getOperator(
  input: unknown,
): (EgyptianOperator & { readonly portabilityWarning: string }) | null {
  const parsed = parseEgyptianMobile(input);
  if (!parsed) return null;
  return { ...parsed.operator, portabilityWarning: PORTABILITY_WARNING };
}

/** Alias of {@link getOperator}. */
export const detectOperator = getOperator;

/**
 * Mask a number for display in logs, receipts and UI, keeping only a few
 * digits visible. Returns `null` when the input is not a valid number.
 *
 * @example
 * ```ts
 * maskEgyptianMobile('01012345678');                        // '0101****678'
 * maskEgyptianMobile('+201012345678', { style: 'e164' });   // '+2010*****678'
 * maskEgyptianMobile('01012345678', { visibleStart: 3, visibleEnd: 2, maskChar: '•' });
 * // '010••••••78'
 * ```
 *
 * @throws {RangeError} when `visibleStart + visibleEnd` would leave nothing
 * masked, when either count is negative/not an integer, or when `maskChar`
 * is not a single character. These are programmer errors, not user input.
 */
export function maskEgyptianMobile(
  input: unknown,
  options: MaskOptions = {},
): string | null {
  const parsed = parseEgyptianMobile(input);
  if (!parsed) return null;

  const { visibleStart = 4, visibleEnd = 3, maskChar = '*', style = 'national' } =
    options;
  const digits = style === 'e164' ? parsed.e164.slice(1) : parsed.national;

  if (
    !Number.isInteger(visibleStart) ||
    !Number.isInteger(visibleEnd) ||
    visibleStart < 0 ||
    visibleEnd < 0 ||
    visibleStart + visibleEnd >= digits.length
  ) {
    throw new RangeError(
      `visibleStart + visibleEnd must be between 0 and ${digits.length - 1} so at least one digit is masked.`,
    );
  }
  if ([...maskChar].length !== 1) {
    throw new RangeError('maskChar must be a single character.');
  }

  const maskedLength = digits.length - visibleStart - visibleEnd;
  const masked =
    digits.slice(0, visibleStart) +
    maskChar.repeat(maskedLength) +
    (visibleEnd === 0 ? '' : digits.slice(-visibleEnd));
  return style === 'e164' ? `+${masked}` : masked;
}

/**
 * Whether two values represent the same Egyptian mobile number,
 * regardless of the form each was written in. Invalid values are
 * never equal — not even to themselves.
 *
 * @example
 * ```ts
 * equalsEgyptianMobile('0101 234 5678', '+201012345678'); // true
 * equalsEgyptianMobile('01012345678', '01112345678');     // false
 * ```
 */
export function equalsEgyptianMobile(a: unknown, b: unknown): boolean {
  const left = normalizeEgyptianMobile(a);
  const right = normalizeEgyptianMobile(b);
  return left !== null && left === right;
}
