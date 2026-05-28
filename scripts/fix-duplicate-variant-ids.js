#!/usr/bin/env node
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Types;

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('Please set MONGODB_URI environment variable');
  process.exit(1);
}

async function main() {
  await mongoose.connect(MONGODB_URI, { maxPoolSize: 5 });
  const db = mongoose.connection.db;
  const coll = db.collection('products_mmo');

  console.log('Scanning for duplicated variant._id across products...');

  const pipeline = [
    { $unwind: '$variants' },
    { $match: { 'variants._id': { $exists: true, $ne: null } } },
    { $group: { _id: '$variants._id', count: { $sum: 1 }, productIds: { $addToSet: '$_id' } } },
    { $match: { count: { $gt: 1 } } }
  ];

  const duplicates = await coll.aggregate(pipeline).toArray();
  if (!duplicates.length) {
    console.log('No duplicated variant._id found.');
    await mongoose.disconnect();
    return;
  }

  console.log(`Found ${duplicates.length} duplicated variant ids.`);

  for (const dup of duplicates) {
    const vid = dup._id;
    console.log('\nDuplicate variant id:', vid, 'appears in', dup.productIds.length, 'products');

    // Fetch products that contain this variant
    const products = await coll.find({ 'variants._id': vid }).toArray();

    // Keep the first product as canonical, update others
    for (let i = 1; i < products.length; i++) {
      const prod = products[i];
      let changed = false;
      const newVariants = (prod.variants || []).map(v => {
        if (String(v._id) === String(vid)) {
          const newId = new ObjectId();
          console.log(` - Reassigning variant id in product ${prod._id}: ${vid} -> ${newId}`);
          changed = true;
          return { ...v, _id: newId };
        }
        return v;
      });

      if (changed) {
        await coll.updateOne({ _id: prod._id }, { $set: { variants: newVariants } });
      }
    }
  }

  console.log('\nDone. Review changes in your DB.');
  await mongoose.disconnect();
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(2);
});
