/* HBWellness public-site configuration and browser-safe helpers.
   No database, remote authentication, or third-party data service is used. */
const CONFIG = {
  brandName: 'HBWellness',
  tagline: 'Wellness that pays.',
  waNumber: '260979603741',
  siteUrl: 'https://wellness-a3c.pages.dev',
  colors: {
    primary: '#174b3b',
    accent: '#c49a55',
    cream: '#fbf9f4',
    dark: '#102b23'
  },
  currency: 'ZMW'
};

function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function waLink(number, message) {
  const digits = String(number || CONFIG.waNumber).replace(/\D/g,'');
  return 'https://wa.me/' + digits + (message ? '?text=' + encodeURIComponent(message) : '');
}

function isPhoneZambia(value) {
  const digits = String(value || '').replace(/\D/g,'');
  return digits.length >= 9 && digits.length <= 12;
}

function telLink(number) {
  return 'tel:' + String(number || '').replace(/[^\d+]/g,'');
}

function mailtoLink(email, subject, body) {
  const params = new URLSearchParams();
  if (subject) params.set('subject',subject);
  if (body) params.set('body',body);
  return 'mailto:' + email + (params.toString() ? '?' + params.toString() : '');
}
