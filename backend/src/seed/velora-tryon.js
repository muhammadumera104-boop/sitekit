// Puts the same-model looks on Velora's home page. Run ONLY together with a frontend deploy that contains
// public/looks/*, because local and live share one database: node src/seed/velora-tryon.js
// Safe to run again. Older stock-photo looks move out of "The Edit" but stay in the shop.
const mongoose = require('mongoose');
const connectDb = require('../config/db');
const m = require('../models');

const LOOKS = [
  ['City Bomber', 'Beige bomber, washed tee, olive cargo trousers and clean sneakers.', 11900, '/looks/street.webp'],
  ['Street Edit', 'Black leather bomber, cobalt turtleneck and a pleated midi skirt.', 14500, '/looks/street-edit.webp'],
  ['Sharp Tailoring', 'Black blazer and wide-leg trousers with a white shirt and slim tie.', 19500, '/looks/tailoring.webp'],
];
const MOVE = { 'Weekend Ease': 'Street Edit', 'Modern Classic': 'Tailoring', 'Power Tailoring': 'Tailoring', 'Shirt & Tie': 'Tailoring' };

(async () => {
  await connectDb();
  const t = await m.Tenant.findOne({ slug: 'velora' });
  if (!t) throw new Error('Run velora.js first');
  const q = { tenantId: t._id };
  const category = async (name) => (await m.MenuCategory.findOne({ ...q, name }))
    || m.MenuCategory.create({ ...q, name, order: await m.MenuCategory.countDocuments(q) });

  const edit = await category('The Edit');
  const sample = await m.MenuItem.findOne({ ...q, 'optionGroups.0': { $exists: true } }).lean();
  for (const [name, target] of Object.entries(MOVE)) {
    await m.MenuItem.updateOne({ ...q, name }, { $set: { categoryId: (await category(target))._id } });
  }
  for (const [order, [name, description, price, image]] of LOOKS.entries()) {
    await m.MenuItem.updateOne({ ...q, name }, { $set: { categoryId: edit._id, description, price, image, order, isAvailable: true, tags: ['featured'], optionGroups: sample.optionGroups } }, { upsert: true });
  }
  await m.Tenant.updateOne({ _id: t._id }, { $set: { 'hero.image': '/looks/street.webp' } });
  console.log('The Edit:', (await m.MenuItem.find({ ...q, categoryId: edit._id }).sort('order').lean()).map((i) => i.name).join(', '));
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
