const router = require('express').Router();
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const auth = require('../middleware/auth');
const wrap = require('../utils/wrap');
const { isMonth, monthRange, shiftMonth, currentMonth } = require('../utils/dates');

router.use(auth);

const pickTotal = (rows, type) => rows.find((r) => r._id === type)?.total || 0;

async function totalsFor(uid, start, end) {
  const rows = await Transaction.aggregate([
    { $match: { user: uid, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);
  return { income: pickTotal(rows, 'income'), expense: pickTotal(rows, 'expense') };
}

// Dashboard data for one month
router.get(
  '/summary',
  wrap(async (req, res) => {
    const month = req.query.month || currentMonth();
    if (!isMonth(month)) return res.status(400).json({ message: 'Month must be in YYYY-MM format' });

    const uid = new mongoose.Types.ObjectId(req.user.id);
    const { start, end, days } = monthRange(month);
    const prevMonth = shiftMonth(month, -1);
    const prev = monthRange(prevMonth);
    const trendStart = monthRange(shiftMonth(month, -5)).start;

    const [totals, previous, byCategory, dailyRows, trendRows, budget, recent] = await Promise.all([
      totalsFor(uid, start, end),
      totalsFor(uid, prev.start, prev.end),
      Transaction.aggregate([
        { $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: uid, date: { $gte: start, $lt: end } } },
        { $group: { _id: { d: { $dateToString: { format: '%d', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { user: uid, date: { $gte: trendStart, $lt: end } } },
        { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
      ]),
      Budget.findOne({ user: uid, month }),
      Transaction.find({ user: uid, date: { $gte: start, $lt: end } }).sort({ date: -1, createdAt: -1 }).limit(5),
    ]);

    // fill every day of the month (so the bar chart has no gaps)
    const daily = Array.from({ length: days }, (_, i) => ({ day: i + 1, expense: 0, income: 0 }));
    dailyRows.forEach((r) => { daily[parseInt(r._id.d) - 1][r._id.t] = r.total; });

    // last 6 months incl. selected one
    const trend = Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5);
      const get = (t) => trendRows.find((r) => r._id.m === m && r._id.t === t)?.total || 0;
      return { month: m, income: get('income'), expense: get('expense') };
    });

    const spentBy = Object.fromEntries(byCategory.map((c) => [c._id, c.total]));
    const b = budget || { overall: 0, categories: [] };

    res.json({
      month,
      totals: {
        ...totals,
        balance: totals.income - totals.expense,
        savingsRate: totals.income > 0 ? Math.round(((totals.income - totals.expense) / totals.income) * 100) : 0,
      },
      previous: { month: prevMonth, ...previous },
      byCategory: byCategory.map((c) => ({ category: c._id, total: c.total, count: c.count })),
      daily,
      trend,
      budget: {
        overall: b.overall,
        spent: totals.expense,
        categories: b.categories.map((c) => ({ category: c.category, limit: c.limit, spent: spentBy[c.category] || 0 })),
      },
      recent,
    });
  })
);

// Yearly report (month by month + category totals)
router.get(
  '/yearly',
  wrap(async (req, res) => {
    const year = parseInt(req.query.year) || new Date().getUTCFullYear();
    if (year < 2000 || year > 2100) return res.status(400).json({ message: 'Invalid year' });
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const [monthRows, catRows] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: uid, date: { $gte: start, $lt: end } } },
        { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const months = Array.from({ length: 12 }, (_, i) => {
      const m = `${year}-${String(i + 1).padStart(2, '0')}`;
      const get = (t) => monthRows.find((r) => r._id.m === m && r._id.t === t)?.total || 0;
      const income = get('income');
      const expense = get('expense');
      return { month: m, income, expense, savings: income - expense };
    });
    const income = months.reduce((s, m) => s + m.income, 0);
    const expense = months.reduce((s, m) => s + m.expense, 0);

    res.json({
      year,
      months,
      totals: { income, expense, savings: income - expense },
      categories: catRows.map((c) => ({ category: c._id, total: c.total })),
    });
  })
);

module.exports = router;
