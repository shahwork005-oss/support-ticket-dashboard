const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Agent = require('../models/Agent');
const Customer = require('../models/Customer');

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/login
// Body: { email, password, type: 'agent' | 'customer' }
exports.login = async (req, res, next) => {
  try {
    const { email, password, type } = req.body;

    const Model = type === 'agent' ? Agent : Customer;
    const user = await Model.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const token = signToken({
      id: user._id,
      email: user.email,
      role: user.role || 'customer',
      type,
    });

    const userData = user.toObject();
    delete userData.password;

    res.json({ success: true, data: { token, user: userData } });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register
// Public — customers self-register
exports.registerCustomer = async (req, res, next) => {
  try {
    const { name, email, password, company, plan } = req.body;

    const exists = await Customer.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 12);
    const customer = await Customer.create({ name, email, password: hashed, company, plan });

    const token = signToken({
      id: customer._id,
      email: customer.email,
      role: 'customer',
      type: 'customer',
    });

    const userData = customer.toObject();
    delete userData.password;

    res.status(201).json({ success: true, data: { token, user: userData } });
  } catch (err) {
    next(err);
  }
};

// POST /api/agents  (admin only — called after auth + adminOnly middleware)
exports.registerAgent = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const exists = await Agent.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 12);
    const agent = await Agent.create({ name, email, password: hashed, role: role || 'agent' });

    const agentData = agent.toObject();
    delete agentData.password;

    res.status(201).json({ success: true, data: agentData });
  } catch (err) {
    next(err);
  }
};
