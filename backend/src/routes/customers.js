const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const { auth } = require('../middleware/auth');

// GET /api/customers  — list active customers (any logged-in user)
router.get('/', auth, async (req, res, next) => {
  try {
    const customers = await Customer.find({ isActive: true })
      .select('name email company plan')
      .lean();
    res.json({ success: true, data: customers });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
