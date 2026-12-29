const Counter = require('../models/Counter');

async function generateId(prefix, key) {
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `${prefix}-${String(counter.seq).padStart(3, '0')}`;
}

module.exports = generateId;
