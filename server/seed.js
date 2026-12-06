// Creates a demo account with ~4 months of sample data:  npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const { shiftMonth, currentMonth } = require('./utils/dates');

const rand = (a, b) => Math.round(a + Math.random() * (b - a));
const EXP = [
  ['Food & Dining', 'Restaurant', 200, 900], ['Groceries', 'Grocery shopping', 300, 1800],
  ['Transport', 'Cab / Metro', 50, 400], ['Shopping', 'Clothes & accessories', 500, 3000],
  ['Entertainment', 'Movie / Streaming', 150, 800], ['Health', 'Pharmacy', 100, 700],
  ['Bills & Utilities', 'Electricity / Internet', 400, 1500],
];

(async () => {
  await connectDB();
  const email = 'demo@example.com';
  const old = await User.findOne({ email });
  if (old) {
    await Transaction.deleteMany({ user: old._id });
    await Budget.deleteMany({ user: old._id });
    await old.deleteOne();
  }
  const user = await User.create({ name: 'Demo User', email, password: 'demo123', currency: '₹' });
  const docs = [];
  const now = currentMonth();
  for (let i = 3; i >= 0; i--) {
    const m = shiftMonth(now, -i);
    const last = i === 0 ? Math.min(new Date().getUTCDate(), 28) : 28;
    const d = (day) => new Date(`${m}-${String(Math.min(day, last)).padStart(2, '0')}T00:00:00.000Z`);
    const add = (type, category, description, amount, day) =>
      docs.push({ user: user._id, type, category, description, amount, date: d(day) });
    add('income', 'Salary', 'Monthly salary', 55000, 1);
    if (Math.random() > 0.4) add('income', 'Freelance', 'Freelance project', rand(3000, 9000), rand(5, 20));
    add('expense', 'Rent', 'House rent', 15000, 2);
    for (let k = 0; k < 22; k++) {
      const [cat, desc, lo, hi] = EXP[rand(0, EXP.length - 1)];
      add('expense', cat, desc, rand(lo, hi), rand(1, last));
    }
  }
  await Transaction.insertMany(docs);
  await Budget.create({
    user: user._id, month: now, overall: 35000,
    categories: [{ category: 'Food & Dining', limit: 5000 }, { category: 'Shopping', limit: 6000 }, { category: 'Groceries', limit: 7000 }],
  });
  console.log(`Seeded ${docs.length} transactions. Login: ${email} / demo123`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
