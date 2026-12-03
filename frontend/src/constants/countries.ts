/* Phone numbers on the sign-up and account screens.
   The countries whose numbers can sign up: the same list as backend/config/countries.js (change both together).
   Left out: countries SMS providers block (Cuba, Iran, North Korea, Syria). Caribbean countries on +1 use the +1 entry. */

export interface Country {
  iso: string;
  name: string;
  /** "+91" */
  dial: string;
}

const LIST: Array<[string, string, string]> = [
  ['AF', "Afghanistan", '+93'], ['AL', "Albania", '+355'], ['DZ', "Algeria", '+213'], ['AD', "Andorra", '+376'],
  ['AO', "Angola", '+244'], ['AR', "Argentina", '+54'], ['AM', "Armenia", '+374'], ['AU', "Australia", '+61'],
  ['AT', "Austria", '+43'], ['AZ', "Azerbaijan", '+994'], ['BH', "Bahrain", '+973'], ['BD', "Bangladesh", '+880'],
  ['BY', "Belarus", '+375'], ['BE', "Belgium", '+32'], ['BZ', "Belize", '+501'], ['BJ', "Benin", '+229'],
  ['BT', "Bhutan", '+975'], ['BO', "Bolivia", '+591'], ['BA', "Bosnia and Herzegovina", '+387'],
  ['BW', "Botswana", '+267'], ['BR', "Brazil", '+55'], ['BN', "Brunei", '+673'], ['BG', "Bulgaria", '+359'],
  ['BF', "Burkina Faso", '+226'], ['BI', "Burundi", '+257'], ['KH', "Cambodia", '+855'], ['CM', "Cameroon", '+237'],
  ['CA', "Canada", '+1'], ['CV', "Cape Verde", '+238'], ['CF', "Central African Republic", '+236'],
  ['TD', "Chad", '+235'], ['CL', "Chile", '+56'], ['CN', "China", '+86'], ['CO', "Colombia", '+57'],
  ['KM', "Comoros", '+269'], ['CG', "Congo", '+242'], ['CD', "Congo (DRC)", '+243'], ['CR', "Costa Rica", '+506'],
  ['CI', "Côte d'Ivoire", '+225'], ['HR', "Croatia", '+385'], ['CY', "Cyprus", '+357'], ['CZ', "Czechia", '+420'],
  ['DK', "Denmark", '+45'], ['DJ', "Djibouti", '+253'], ['EC', "Ecuador", '+593'], ['EG', "Egypt", '+20'],
  ['SV', "El Salvador", '+503'], ['GQ', "Equatorial Guinea", '+240'], ['ER', "Eritrea", '+291'],
  ['EE', "Estonia", '+372'], ['SZ', "Eswatini", '+268'], ['ET', "Ethiopia", '+251'], ['FJ', "Fiji", '+679'],
  ['FI', "Finland", '+358'], ['FR', "France", '+33'], ['GA', "Gabon", '+241'], ['GM', "Gambia", '+220'],
  ['GE', "Georgia", '+995'], ['DE', "Germany", '+49'], ['GH', "Ghana", '+233'], ['GR', "Greece", '+30'],
  ['GT', "Guatemala", '+502'], ['GN', "Guinea", '+224'], ['GW', "Guinea-Bissau", '+245'], ['GY', "Guyana", '+592'],
  ['HT', "Haiti", '+509'], ['HN', "Honduras", '+504'], ['HK', "Hong Kong", '+852'], ['HU', "Hungary", '+36'],
  ['IS', "Iceland", '+354'], ['IN', "India", '+91'], ['ID', "Indonesia", '+62'], ['IQ', "Iraq", '+964'],
  ['IE', "Ireland", '+353'], ['IL', "Israel", '+972'], ['IT', "Italy", '+39'], ['JP', "Japan", '+81'],
  ['JO', "Jordan", '+962'], ['KZ', "Kazakhstan", '+7'], ['KE', "Kenya", '+254'], ['KW', "Kuwait", '+965'],
  ['KG', "Kyrgyzstan", '+996'], ['LA', "Laos", '+856'], ['LV', "Latvia", '+371'], ['LB', "Lebanon", '+961'],
  ['LS', "Lesotho", '+266'], ['LR', "Liberia", '+231'], ['LY', "Libya", '+218'], ['LI', "Liechtenstein", '+423'],
  ['LT', "Lithuania", '+370'], ['LU', "Luxembourg", '+352'], ['MO', "Macau", '+853'], ['MG', "Madagascar", '+261'],
  ['MW', "Malawi", '+265'], ['MY', "Malaysia", '+60'], ['MV', "Maldives", '+960'], ['ML', "Mali", '+223'],
  ['MT', "Malta", '+356'], ['MR', "Mauritania", '+222'], ['MU', "Mauritius", '+230'], ['MX', "Mexico", '+52'],
  ['MD', "Moldova", '+373'], ['MC', "Monaco", '+377'], ['MN', "Mongolia", '+976'], ['ME', "Montenegro", '+382'],
  ['MA', "Morocco", '+212'], ['MZ', "Mozambique", '+258'], ['MM', "Myanmar", '+95'], ['NA', "Namibia", '+264'],
  ['NP', "Nepal", '+977'], ['NL', "Netherlands", '+31'], ['NZ', "New Zealand", '+64'], ['NI', "Nicaragua", '+505'],
  ['NE', "Niger", '+227'], ['NG', "Nigeria", '+234'], ['MK', "North Macedonia", '+389'], ['NO', "Norway", '+47'],
  ['OM', "Oman", '+968'], ['PK', "Pakistan", '+92'], ['PS', "Palestine", '+970'], ['PA', "Panama", '+507'],
  ['PG', "Papua New Guinea", '+675'], ['PY', "Paraguay", '+595'], ['PE', "Peru", '+51'], ['PH', "Philippines", '+63'],
  ['PL', "Poland", '+48'], ['PT', "Portugal", '+351'], ['QA', "Qatar", '+974'], ['RO', "Romania", '+40'],
  ['RU', "Russia", '+7'], ['RW', "Rwanda", '+250'], ['SA', "Saudi Arabia", '+966'], ['SN', "Senegal", '+221'],
  ['RS', "Serbia", '+381'], ['SC', "Seychelles", '+248'], ['SL', "Sierra Leone", '+232'], ['SG', "Singapore", '+65'],
  ['SK', "Slovakia", '+421'], ['SI', "Slovenia", '+386'], ['SO', "Somalia", '+252'], ['ZA', "South Africa", '+27'],
  ['KR', "South Korea", '+82'], ['SS', "South Sudan", '+211'], ['ES', "Spain", '+34'], ['LK', "Sri Lanka", '+94'],
  ['SD', "Sudan", '+249'], ['SR', "Suriname", '+597'], ['SE', "Sweden", '+46'], ['CH', "Switzerland", '+41'],
  ['TW', "Taiwan", '+886'], ['TJ', "Tajikistan", '+992'], ['TZ', "Tanzania", '+255'], ['TH', "Thailand", '+66'],
  ['TL', "Timor-Leste", '+670'], ['TG', "Togo", '+228'], ['TN', "Tunisia", '+216'], ['TR', "Türkiye", '+90'],
  ['TM', "Turkmenistan", '+993'], ['UG', "Uganda", '+256'], ['UA', "Ukraine", '+380'],
  ['AE', "United Arab Emirates", '+971'], ['GB', "United Kingdom", '+44'], ['US', "United States", '+1'],
  ['UY', "Uruguay", '+598'], ['UZ', "Uzbekistan", '+998'], ['VE', "Venezuela", '+58'], ['VN', "Vietnam", '+84'],
  ['YE', "Yemen", '+967'], ['ZM', "Zambia", '+260'], ['ZW', "Zimbabwe", '+263'],
];

export const COUNTRIES: Country[] = LIST.map(([iso, name, dial]) => ({ iso, name, dial }));

export const DEFAULT_COUNTRY_CODE = '+91';
export const DEFAULT_COUNTRY = COUNTRIES.find((c) => c.iso === 'IN')!;

/** 🇮🇳 from "IN" (Windows shows the two letters instead of a flag). */
export const flag = (iso: string) => String.fromCodePoint(...iso.split('').map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));

/** A country code the backend accepts ("+91", "+44"…). */
export const isCountryCode = (cc: string) => COUNTRIES.some((c) => c.dial === cc);

/** The country for a code, preferring `iso` when several share it (+1: United States / Canada, +7: Russia / Kazakhstan). */
export function countryFor(cc: string, iso?: string): Country | undefined {
  const all = COUNTRIES.filter((c) => c.dial === cc).sort((a, b) => rank(a) - rank(b));
  return all.find((c) => c.iso === iso) || all[0];
}

/** Shown before anything is typed. */
const POPULAR = ['IN', 'AE', 'US', 'GB', 'CA', 'AU', 'SG', 'SA'];
/** Popular countries first when several share a code (+1 → United States before Canada). */
const rank = (c: Country) => (POPULAR.indexOf(c.iso) + 1 || 99);

/**
 * Countries matching what the user typed in the country-code box: digits match the dial code from the start
 * ("91" → +91 India first, then +912…), letters match the name ("ind" → India, Indonesia). Exact code first.
 */
export function searchCountries(text: string, max = 8): Country[] {
  const t = text.trim().toLowerCase();
  const digits = t.replace(/\D/g, '');
  if (!t || t === '+') return POPULAR.map((iso) => COUNTRIES.find((c) => c.iso === iso)!).slice(0, max);
  const hits = /^\+?\d+$/.test(t)
    ? COUNTRIES.filter((c) => c.dial.slice(1).startsWith(digits)).sort((a, b) => a.dial.length - b.dial.length || a.dial.localeCompare(b.dial) || rank(a) - rank(b) || a.name.localeCompare(b.name))
    : COUNTRIES.filter((c) => c.name.toLowerCase().includes(t)).sort((a, b) => Number(!a.name.toLowerCase().startsWith(t)) - Number(!b.name.toLowerCase().startsWith(t)));
  return hits.slice(0, max);
}

/** Digits allowed in a mobile number for a country code, and the error to show (same rules as the backend). */
export function mobileRule(cc: string): { max: number; test: (m: string) => boolean; error: string } {
  if (cc === '+91') return { max: 10, test: (m) => /^[6-9]\d{9}$/.test(m), error: 'Enter a valid 10 digit mobile number starting with 6, 7, 8 or 9.' };
  const max = Math.min(14, 15 - cc.replace(/\D/g, '').length);
  return { max, test: (m) => /^\d+$/.test(m) && m.length >= 6 && m.length <= max, error: 'Enter a valid mobile number (6 to ' + max + ' digits, without the country code).' };
}
