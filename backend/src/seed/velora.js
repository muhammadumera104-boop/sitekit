// Creates the "Velora" styling-studio store and its owner account. Run once: node src/seed/velora.js
// The owner's email comes from VELORA_OWNER_EMAIL. A random password is written to backend/.env.velora-owner
// (gitignored). Prices, texts and delivery areas are SAMPLE data; photos are free-licence Unsplash pictures.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDb = require('../config/db');
const models = require('../models');
const { createTenant } = require('../services/tenants');

const un = (id, w = 800, h = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=75&auto=format&fit=crop`;
const SIZE = { name: 'Size', required: true, multiple: false, options: ['XS', 'S', 'M', 'L', 'XL'].map((name) => ({ name, price: 0 })) };
const look = (name, description, price, photo, tags = []) => ({ name, description, price, image: un(photo), tags, optionGroups: [SIZE] });

// All looks by category; ORDER below picks the showcase ones.
const LOOKS = [
  { name: 'Street Edit', items: [
    look('Weekend Ease', 'Relaxed graphic tee, denim mini and high-top sneakers.', 8900, '1780566758417-22c8f59db792', ['featured']),
    look('Off Duty', 'Oversized washed tee over straight flared denim.', 7900, '1780566759997-6a4eabceaa10', ['new']),
  ] },
  { name: 'Tailoring', items: [
    look('Modern Classic', 'Longline black blazer, soft white shirt and cream trousers.', 18500, '1665832101704-e79aa7af6ba0', ['featured', 'bestseller']),
    look('Power Tailoring', 'Sharp black jacket with a pencil skirt and crisp collar.', 16900, '1736939658882-a6bf57cd0e9d', ['bestseller']),
    look('Shirt & Tie', 'Boxy white shirt, sky-blue tie and a fluid midi skirt.', 12900, '1759350075145-92fa877c632a', ['new']),
  ] },
  { name: 'Evening', items: [
    look('Longline Layers', 'Floor-skimming coat over a cropped jacket and tall boots.', 21500, '1698942195072-485432a2f726', ['featured']),
    look('Evening Blazer', 'Navy blazer dress with fine strap heels.', 14900, '1730308234248-37a8fe30fb45'),
    look('After Dark', 'Black blazer with wide-leg trousers.', 15900, '1704642406929-ea6d2099f063'),
  ] },
];
// Showcase order: the home page scroll shows the first category. Keep it to white-background photos.
const ORDER = ['Weekend Ease', 'Modern Classic', 'Power Tailoring', 'Shirt & Tie'];

(async () => {
  const email = (process.env.VELORA_OWNER_EMAIL || '').trim().toLowerCase();
  if (!email) throw new Error('Set VELORA_OWNER_EMAIL');
  await connectDb();
  if (await models.Tenant.exists({ slug: 'velora' })) { console.log('velora already exists'); return mongoose.disconnect(); }

  const like = await models.Tenant.findOne({ slug: 'fashionhub' }).lean();
  if (!like) throw new Error('Run the main seed first (fashionhub is used for plan and feature settings)');
  const password = `Velora-${crypto.randomBytes(6).toString('base64url')}`;

  // Showcase looks go into the first category so they come first on the home page.
  const all = LOOKS.flatMap((c) => c.items);
  const showcase = ORDER.map((n) => all.find((i) => i.name === n));
  const categories = [{ name: 'The Edit', items: showcase }, ...LOOKS.map((c) => ({ name: c.name, items: c.items.filter((i) => !ORDER.includes(i.name)) })).filter((c) => c.items.length)];

  const admin = await models.User.findOne({ role: 'super_admin' });
  const { tenant } = await createTenant({
    name: 'Velora', slug: 'velora', businessType: 'styling', templateKey: 'store', status: 'active',
    owner: { name: 'Muhammad Umer', email },
    branding: { tagline: 'Personal styling and curated outfits, delivered to your door.' },
    theme: { primary: '#c2416b', secondary: '#16130f', fontHeading: 'var(--font-playfair), Georgia, serif', fontBody: 'var(--font-jakarta), system-ui, sans-serif', radius: '2px', mode: 'light' },
    hero: { title: 'Your style.', subtitle: 'Thoughtfully curated.', image: un('1665832101704-e79aa7af6ba0', 900, 1200) },
    about: 'Velora is a small styling studio. Tell us how you spend your days and we put complete outfits together for you, ready to wear.',
    contact: { email, address: 'Karachi, Pakistan' },
    seo: { title: 'Velora | Personal styling & curated outfits', description: 'Curated outfits chosen by a stylist. Explore the looks and order online.' },
    categories,
  }, admin, { password });

  const extra = {};
  if (like.planId) extra.planId = like.planId;
  if (like.features) extra.features = like.features;
  extra.ordering = like.ordering;
  await models.Tenant.updateOne({ _id: tenant._id }, { $set: extra });

  const branch = await models.Branch.create({ tenantId: tenant._id, name: 'Studio', address: 'Karachi' });
  const areas = await models.ServiceArea.find({ tenantId: like._id }).lean();
  if (areas.length) await models.ServiceArea.insertMany(areas.map(({ city, name, deliveryFee }) => ({ tenantId: tenant._id, city, name, deliveryFee, branchId: branch._id })));
  await models.AuditLog.create({ userId: admin._id, tenantId: tenant._id, action: 'tenant.create', details: { slug: 'velora', seeded: true } });

  fs.writeFileSync(path.join(__dirname, '../../.env.velora-owner'), `VELORA_OWNER_EMAIL=${email}\nVELORA_OWNER_PASSWORD=${password}\n`);
  console.log(`velora created; ${all.length} looks, ${areas.length} delivery areas; login saved to backend/.env.velora-owner`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
