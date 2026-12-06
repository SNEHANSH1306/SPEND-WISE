const router = require('express').Router();
const { body, param } = require('express-validator');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const wrap = require('../utils/wrap');
const CATEGORIES = require('../config/categories');
const { isMonth, monthRange } = require('../utils/dates');

router.use(auth);

const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1e9 }).withMessage('Amount must be greater than 0').toFloat(),
  body('category')
    .custom((v, { req }) => (CATEGORIES[req.body.type] || []).includes(v))
    .withMessage('Invalid category for this transaction type'),
  body('description').trim().isLength({ min: 1, max: 100 }).withMessage('Description is required (max 100 chars)'),
  body('date').isISO8601().withMessage('Enter a valid date').toDate(),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 300 }).withMessage('Note is too long'),
  validate,
];

const pick = (b) => ({
  type: b.type, amount: b.amount, category: b.category,
  description: b.description, date: b.date, note: b.note || '',
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildQuery(userId, q) {
  const query = { user: userId };
  if (['income', 'expense'].includes(q.type)) query.type = q.type;
  if (q.category) query.category = String(q.category);
  if (q.search) query.description = { $regex: escapeRegex(String(q.search).slice(0, 50)), $options: 'i' };
  if (isMonth(q.month)) {
    const { start, end } = monthRange(q.month);
    query.date = { $gte: start, $lt: end };
  } else if (q.from || q.to) {
    query.date = {};
    if (q.from && !isNaN(new Date(q.from))) query.date.$gte = new Date(q.from);
    if (q.to && !isNaN(new Date(q.to))) query.date.$lt = new Date(new Date(q.to).getTime() + 86400000);
  }
  return query;
}

// List with filters + pagination
router.get(
  '/',
  wrap(async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const query = buildQuery(req.user.id, req.query);
    const [items, total] = await Promise.all([
      Transaction.find(query).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(query),
    ]);
    res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  })
);

// Export CSV (same filters as list)
router.get(
  '/export',
  wrap(async (req, res) => {
    const rows = await Transaction.find(buildQuery(req.user.id, req.query)).sort({ date: -1 });
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      'Date,Type,Category,Description,Amount,Note',
      ...rows.map((t) =>
        [t.date.toISOString().slice(0, 10), t.type, t.category, t.description, t.amount, t.note].map(esc).join(',')
      ),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  })
);

router.post(
  '/',
  rules,
  wrap(async (req, res) => {
    const txn = await Transaction.create({ ...pick(req.body), user: req.user.id });
    res.status(201).json(txn);
  })
);

router.put(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid id'), ...rules],
  wrap(async (req, res) => {
    const txn = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    res.json(txn);
  })
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid id'), validate],
  wrap(async (req, res) => {
    const txn = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Transaction deleted' });
  })
);

module.exports = router;
