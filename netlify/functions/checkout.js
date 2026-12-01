// J. Rapha checkout: turns the bag into a Stripe Checkout page.
// Prices come from catalog.json on the server, never from the browser.
const CATALOG = require('./catalog.json');
const SIZES = ['0–3m','3–6m','6–12m','12–18m','18–24m','2–3y','4–5y','6–7y','8–10y'];
const FREE_OVER = 10000;   // £100 in pence
const DELIVERY = 395;      // £3.95
const SITE = process.env.SITE_URL || 'https://jrapha.co.uk';
const ALLOWED = [SITE, 'https://www.jrapha.co.uk', 'https://ceojrapha.github.io'];

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : SITE,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

// Stripe wants form encoding: a[b][0][c]=d
function form(obj, prefix, out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
}

exports.handler = async (event) => {
  const headers = cors(event.headers.origin || event.headers.Origin);
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: 'POST only' };
  try {
    const { items } = JSON.parse(event.body || '{}');
    if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error('Your bag is empty.');
    let subtotal = 0;
    const line_items = items.map((it) => {
      const p = CATALOG[it.id];
      const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
      if (!p) throw new Error('Unknown item.');
      if (!SIZES.includes(it.size)) throw new Error('Please choose a size.');
      subtotal += p.price * 100 * qty;
      return {
        quantity: qty,
        price_data: {
          currency: 'gbp',
          unit_amount: p.price * 100,
          product_data: {
            name: `${p.name} — size ${it.size}`,
            description: 'Handmade by J. Rapha',
            metadata: { id: it.id, size: it.size },
          },
        },
      };
    });
    const free = subtotal >= FREE_OVER;
    const session = {
      mode: 'payment',
      line_items,
      shipping_address_collection: { allowed_countries: ['GB'] },
      shipping_options: [{
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: free ? 'Free UK delivery · Royal Mail Tracked' : 'UK delivery · Royal Mail Tracked',
          fixed_amount: { amount: free ? 0 : DELIVERY, currency: 'gbp' },
          delivery_estimate: { minimum: { unit: 'business_day', value: 2 }, maximum: { unit: 'business_day', value: 4 } },
        },
      }],
      phone_number_collection: { enabled: true },
      managed_payments: { enabled: false },
      custom_text: { submit: { message: 'Every J. Rapha piece is handmade with love. Thank you for supporting a family business.' } },
      branding_settings: {
        display_name: 'J. Rapha', background_color: '#FBF9F5', button_color: '#30291F',
        border_style: 'rectangular', font_family: 'lora',
      },
      success_url: SITE + '/?order=thanks',
      cancel_url: SITE + '/?order=cancelled',
      metadata: { source: 'jrapha.co.uk' },
    };
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form(session),
    });
    const data = await res.json();
    if (!res.ok) throw new Error((data.error && data.error.message) || 'Checkout is unavailable.');
    return { statusCode: 200, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ url: data.url }) };
  } catch (e) {
    return { statusCode: 400, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ error: e.message }) };
  }
};
