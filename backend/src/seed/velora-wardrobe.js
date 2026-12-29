// Adds 35 more looks to Velora so the fitting room has a real wardrobe. Run ONLY after the frontend with the /look route
// is deployed (local and live share one database): node src/seed/velora-wardrobe.js   Safe to run again (upserts by name).
// Each look's picture is /look?<outfit>: the same fitting-room model wearing it. Prices are sample data.
const mongoose = require('mongoose');
const connectDb = require('../config/db');
const m = require('../models');

const W = 'f6f4ef', K = '171717', DEN = '3d5a86', LDEN = 'a9cdea';
// [category, name, description, price, outfit]
const LOOKS = [
  ['Denim', 'Everyday Denim', 'Crisp white tee, mid-blue straight jeans and clean white sneakers.', 6900, `top=tee.${W}&bottom=jeans.${DEN}&shoes=sneaker.f4f4f4`],
  ['Denim', 'Denim Edit', 'Denim jacket over a white tee with black skinny jeans and ankle boots.', 12900, `top=tee.${W}&bottom=skinny.${K}&outer=denim.${DEN}&shoes=boot.${K}`],
  ['Denim', 'Cream & Sky', 'Cream knit sweater with light-wash jeans and white sneakers.', 9400, `top=knit.ece0c8&bottom=jeans.${LDEN}&shoes=sneaker.f4f4f4`],
  ['Denim', 'Weekend Cargo', 'Grey tee, olive cargo trousers and white sneakers.', 8200, `top=tee.8a8a8e&bottom=cargo.6b6a3c&shoes=sneaker.f4f4f4`],
  ['Denim', 'Denim Midi', 'White tee tucked into a denim midi skirt with white sneakers.', 7800, `top=tee.${W}&bottom=midi.${DEN}&shoes=sneaker.f4f4f4`],
  ['Denim', 'Sunday Shorts', 'Easy white tee and blue denim shorts with sneakers.', 5900, `top=tee.${W}&bottom=shorts.${DEN}&shoes=sneaker.f4f4f4`],
  ['Knitwear', 'Cobalt Knit', 'Bold cobalt sweater, black trousers and polished loafers.', 11800, `top=knit.2750c4&bottom=trousers.${K}&shoes=loafer.${K}`],
  ['Knitwear', 'Camel Layers', 'Cream turtleneck under a long camel coat with charcoal trousers and black boots.', 22500, `top=turtleneck.ece0c8&bottom=trousers.3b3b3f&outer=coat.b98a55&shoes=boot.${K}`],
  ['Knitwear', 'Rose Sweater', 'Soft rose knit with a cream midi skirt and black heels.', 12400, `top=knit.d4607d&bottom=midi.ece0c8&shoes=heel.${K}`],
  ['Knitwear', 'Grey Marl', 'Relaxed grey knit with wide black trousers and sneakers.', 10900, `top=knit.8a8a8e&bottom=wide.${K}&shoes=sneaker.f4f4f4`],
  ['Knitwear', 'Sage Casual', 'Sage knit, cream trousers and loafers.', 11200, `top=knit.9fb39a&bottom=trousers.ece0c8&shoes=loafer.2a1d17`],
  ['Knitwear', 'Rust Autumn', 'Rust sweater, chocolate midi skirt and tall black boots.', 13600, `top=knit.b0532c&bottom=midi.4a2f22&shoes=tallboot.${K}`],
  ['Knitwear', 'Teal Layers', 'Teal turtleneck with a charcoal pleated skirt and ankle boots.', 12800, `top=turtleneck.1f7a80&bottom=pleated.3b3b3f&shoes=boot.${K}`],
  ['Dresses', 'Emerald Midi', 'Emerald midi dress with a V neck and black heels.', 15900, `dress=midi.0f7a5a&shoes=heel.${K}`],
  ['Dresses', 'Black Slip', 'A sleek black midi dress, finished with heels.', 13900, `dress=midi.${K}&shoes=heel.${K}`],
  ['Dresses', 'Blush Mini', 'Blush mini dress with white sneakers for the day.', 8900, `dress=mini.efc5c5&shoes=sneaker.f4f4f4`],
  ['Dresses', 'Wine Maxi', 'Long-sleeved wine maxi dress and black heels.', 18900, `dress=maxi.6d1f2f&sl=long&shoes=heel.${K}`],
  ['Dresses', 'Navy Day Dress', 'Navy midi dress under a cream blazer with loafers.', 17400, `dress=midi.1e2a4a&outer=blazer.ece0c8&shoes=loafer.${K}`],
  ['Dresses', 'Sunny Mini', 'Mustard mini dress and clean sneakers.', 8400, `dress=mini.edc84a&shoes=sneaker.f4f4f4`],
  ['Tailoring', 'Office Classic', 'White shirt, charcoal trousers, navy blazer and loafers.', 21900, `top=shirt.${W}&bottom=trousers.3b3b3f&outer=blazer.1e2a4a&shoes=loafer.${K}`],
  ['Tailoring', 'Pencil & Pearl', 'Ivory shirt, black pencil skirt and blazer with heels.', 19800, `top=shirt.efe8d8&bottom=pencil.${K}&outer=blazer.${K}&shoes=heel.${K}`],
  ['Tailoring', 'Camel Suit', 'Camel blazer and matching trousers over a white shirt.', 24500, `top=shirt.${W}&bottom=trousers.b98a55&outer=blazer.b98a55&shoes=loafer.2a1d17`],
  ['Tailoring', 'Power Red', 'Red blazer, black trousers, white shirt and heels.', 20900, `top=shirt.${W}&bottom=trousers.${K}&outer=blazer.c22b34&shoes=heel.${K}`],
  ['Tailoring', 'Pink Blazer Day', 'Pink blazer with cream trousers, a white tee and heels.', 18600, `top=tee.${W}&bottom=trousers.${W}&outer=blazer.e68aa8&shoes=heel.${K}`],
  ['Tailoring', 'Longline Black', 'Longline black blazer, black turtleneck and wide trousers.', 23800, `top=turtleneck.${K}&bottom=wide.${K}&outer=longblazer.${K}&shoes=heel.${K}`],
  ['Street', 'Varsity Casual', 'Navy bomber, white tee, blue jeans and sneakers.', 11400, `top=tee.${W}&bottom=jeans.${DEN}&outer=bomber.1e2a4a&shoes=sneaker.f4f4f4`],
  ['Street', 'Olive Utility', 'Olive bomber, white tee, black cargo trousers and boots.', 12600, `top=tee.${W}&bottom=cargo.${K}&outer=bomber.6b6a3c&shoes=boot.${K}`],
  ['Street', 'Black Out', 'All black: tee, skinny jeans, bomber and boots.', 13400, `top=tee.${K}&bottom=skinny.${K}&outer=bomber.${K}&shoes=boot.${K}`],
  ['Street', 'Mustard Day', 'Mustard tee with cream wide trousers and sneakers.', 8600, `top=tee.d5a21f&bottom=wide.ece0c8&shoes=sneaker.f4f4f4`],
  ['Evening', 'Burgundy Night', 'Burgundy midi dress under a black coat with heels.', 26500, `dress=midi.6d1f2f&outer=coat.${K}&shoes=heel.${K}`],
  ['Evening', 'Silver Evening', 'Silver midi dress and black heels.', 19500, `dress=midi.b9bcc2&shoes=heel.${K}`],
  ['Evening', 'Cocktail Pink', 'Rose pink mini dress with heels.', 14500, `dress=mini.d4607d&shoes=heel.${K}`],
  ['Evening', 'Lilac Pleats', 'White shirt with a lilac pleated skirt and heels.', 15800, `top=shirt.${W}&bottom=pleated.b9a3d9&shoes=heel.${K}`],
  ['Outerwear', 'Winter Walk', 'Long charcoal coat, white knit, black trousers and tall boots.', 27500, `top=knit.${W}&bottom=trousers.${K}&outer=coat.3b3b3f&shoes=tallboot.${K}`],
  ['Outerwear', 'Trench Classic', 'Sand trench coat, white shirt, jeans and brown boots.', 23900, `top=shirt.${W}&bottom=jeans.${DEN}&outer=coat.d9c3a0&shoes=boot.6b4630`],
];

(async () => {
  await connectDb();
  const t = await m.Tenant.findOne({ slug: 'velora' });
  if (!t) throw new Error('Run velora.js first');
  const q = { tenantId: t._id };
  const sample = await m.MenuItem.findOne({ ...q, 'optionGroups.0': { $exists: true } }).lean();
  if (!sample) throw new Error('No sample item with a Size option found');
  const cats = {};
  const category = async (name) => cats[name] || (cats[name] = (await m.MenuCategory.findOne({ ...q, name }))
    || await m.MenuCategory.create({ ...q, name, order: await m.MenuCategory.countDocuments(q) }));
  let n = 0;
  for (const [cat, name, description, price, outfit] of LOOKS) {
    const c = await category(cat);
    await m.MenuItem.updateOne({ ...q, name }, { $set: { categoryId: c._id, description, price, image: `/look?${outfit}`, order: n, isAvailable: true, tags: [], optionGroups: sample.optionGroups } }, { upsert: true });
    n += 1;
  }
  console.log(`${n} looks in ${Object.keys(cats).length} categories`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
