const router = require('express').Router();
const { body } = require('express-validator');
const Budget = require('../models/Budget');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const wrap = require('../utils/wrap');
const CATEGORIES = require('../config/categories');
const { isMonth } = require('../utils/dates');

router.use(auth);

const checkMonth = (req, res, next) =>
  isMonth(req.params.month) ? next() : res.status(400).json({ message: 'Month must be in YYYY-MM format' });

router.get(
  '/:month',
  checkMonth,
  wrap(async (req, res) => {
    const budget = await Budget.findOne({ user: req.user.id, month: req.params.month });
    res.json(budget || { month: req.params.month, overall: 0, categories: [] });
  })
);

router.put(
  '/:month',
  checkMonth,
  [
    body('overall').isFloat({ min: 0, max: 1e9 }).withMessage('Overall budget must be 0 or more').toFloat(),
    body('categories').isArray({ max: 20 }).withMessage('Categories must be a list'),
    body('categories.*.category').isIn(CATEGORIES.expense).withMessage('Invalid budget category'),
    body('categories.*.limit').isFloat({ min: 1, max: 1e9 }).withMessage('Category limit must be at least 1').toFloat(),
    validate,
  ],
  wrap(async (req, res) => {
    const seen = new Set();
    const categories = req.body.categories.filter((c) => !seen.has(c.category) && seen.add(c.category));
    const budget = await Budget.findOneAndUpdate(
      { user: req.user.id, month: req.params.month },
      { overall: req.body.overall, categories },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
    res.json(budget);
  })
);

module.exports = router;
