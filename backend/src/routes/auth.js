const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { login, registerCustomer } = require('../controllers/authController');

// POST /api/auth/login  (agents + customers)
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    body('type').isIn(['agent', 'customer']).withMessage('type must be agent or customer'),
  ],
  validate,
  login
);

// POST /api/auth/register  (customers only — public)
router.post(
  '/register',
  [
    body('name').notEmpty().trim().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('plan').optional().isIn(['free', 'starter', 'pro', 'enterprise']),
  ],
  validate,
  registerCustomer
);

module.exports = router;
