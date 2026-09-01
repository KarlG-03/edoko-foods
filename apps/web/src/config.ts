/** Static storefront branding/config for the Edoko Foods catering site. */
export const BRAND = {
  name: 'Edoko Foods',
  tagline: 'Catering',
  location: 'Cagayan de Oro City',
  blurb:
    'Premium catering for every occasion — from intimate gatherings to grand celebrations. Build your menu, set your event, and let us handle the rest.',
  story:
    'Edoko Foods is a catering kitchen built on a simple idea: great food, served with care, turns any gathering into an occasion. Every dish is prepared fresh by our team and plated to impress — so you can focus on your guests.',
  facebookUrl: 'https://www.facebook.com/',
  instagramUrl: 'https://www.instagram.com/',
  phone: '+63 900 000 0000',
  email: 'hello@edokofoods.com',
} as const;

/**
 * Free stock photo (Unsplash license — commercial use allowed, no attribution
 * required). Swap for brand photography when it is available.
 */
export const HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=2000&q=80';

export const HIGHLIGHTS = [
  { icon: 'utensils', title: 'Curated menu', text: 'Appetizers to desserts, crafted by our kitchen for every palate.' },
  { icon: 'clock', title: 'On-time service', text: 'Punctual delivery and setup so your event runs without a hitch.' },
  { icon: 'mapPin', title: 'Any venue', text: 'We cater wherever you celebrate — indoors, outdoors, anywhere.' },
  { icon: 'heart', title: 'Made with care', text: 'Fresh ingredients, thoughtful plating, and a team that cares.' },
] as const;

export const STEPS = [
  { title: 'Build your menu', text: 'Browse the menu and choose the dishes for your event.' },
  { title: 'Set the details', text: 'Tell us the date, time, venue, and how many guests.' },
  { title: 'We confirm', text: 'Our team reviews your order and calls to finalise everything.' },
  { title: 'Served fresh', text: 'We arrive, set up, and serve — you enjoy the celebration.' },
] as const;
