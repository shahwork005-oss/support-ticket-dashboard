const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const Agent = require('../models/Agent');
const validate = require('../middleware/validate');
const { auth, adminOnly } = require('../middleware/auth');
const { registerAgent } = require('../controllers/authController');

// GET /api/agents  — list active agents (any logged-in user)
router.get('/', auth, async (req, res, next) => {
  try {
    const agents = await Agent.find({ isActive: true })
      .select('name email avatarInitials role')
      .lean();
    res.json({ success: true, data: agents });
  } catch (err) {
    next(err);
  }
});

// POST /api/agents  — register a new agent (admin only)
router.post(
  '/',
  auth,
  adminOnly,
  [
    body('name').notEmpty().trim().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['agent', 'admin']).withMessage('role must be agent or admin'),
  ],
  validate,
  registerAgent
);

module.exports = router;
