const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const wrap = require('../utils/wrap');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });

router.post(
  '/signup',
  [
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 6, max: 72 }).withMessage('Password must be at least 6 characters'),
    validate,
  ],
  wrap(async (req, res) => {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email is already registered' });
    const user = await User.create({ name, email, password });
    res.status(201).json({ token: sign(user.id), user });
  })
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    validate,
  ],
  wrap(async (req, res) => {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    if (!user || !(await user.matchPassword(req.body.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: sign(user.id), user });
  })
);

router.get(
  '/me',
  auth,
  wrap(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });
    res.json({ user });
  })
);

router.put(
  '/me',
  auth,
  [
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('currency').isIn(['₹', '$', '€', '£']).withMessage('Invalid currency'),
    validate,
  ],
  wrap(async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name: req.body.name, currency: req.body.currency },
      { new: true, runValidators: true }
    );
    res.json({ user });
  })
);

module.exports = router;
