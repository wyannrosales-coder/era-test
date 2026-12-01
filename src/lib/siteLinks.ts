/**
 * Where the site's outside links go. The policies live on the current epiisod.com until this
 * site has its own pages; the socials are EPIISOD's own accounts (knowledge/company.md).
 */
export const POLICY_LINKS = {
  privacy: 'https://epiisod.com/en-au/privacy-policy',
  cancellation: 'https://epiisod.com/en-au/cancellation-policy',
  cookies: 'https://epiisod.com/en-au/cookie-policy',
};

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/epiisod.au/',
  facebook: 'https://www.facebook.com/EPIISOD.AU/',
  tiktok: 'https://www.tiktok.com/@epiisod.au',
};

/** Calling codes for the phone fields: the main student markets first, then the rest A–Z. */
export const DIAL_CODES: { country: string; code: string }[] = [
  { country: 'Australia', code: '+61' },
  { country: 'China', code: '+86' },
  { country: 'India', code: '+91' },
  { country: 'United Kingdom', code: '+44' },
  { country: 'Hong Kong', code: '+852' },
  { country: 'Indonesia', code: '+62' },
  { country: 'Malaysia', code: '+60' },
  { country: 'Singapore', code: '+65' },
  { country: 'Vietnam', code: '+84' },
  { country: 'Nepal', code: '+977' },
  { country: 'Bangladesh', code: '+880' },
  { country: 'Brazil', code: '+55' },
  { country: 'Canada', code: '+1' },
  { country: 'Colombia', code: '+57' },
  { country: 'France', code: '+33' },
  { country: 'Germany', code: '+49' },
  { country: 'Italy', code: '+39' },
  { country: 'Japan', code: '+81' },
  { country: 'Kenya', code: '+254' },
  { country: 'Macau', code: '+853' },
  { country: 'New Zealand', code: '+64' },
  { country: 'Nigeria', code: '+234' },
  { country: 'Pakistan', code: '+92' },
  { country: 'Philippines', code: '+63' },
  { country: 'Saudi Arabia', code: '+966' },
  { country: 'South Korea', code: '+82' },
  { country: 'Spain', code: '+34' },
  { country: 'Sri Lanka', code: '+94' },
  { country: 'Taiwan', code: '+886' },
  { country: 'Thailand', code: '+66' },
  { country: 'United Arab Emirates', code: '+971' },
  { country: 'United States', code: '+1' },
];
