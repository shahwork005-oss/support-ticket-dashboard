const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Agent = require('../models/Agent');

exports.getStats = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const isAgent = req.user.type === 'agent' && !isAdmin;
    const isCustomer = req.user.type === 'customer';
    const adminMine = isAdmin && req.query.mine === 'true';

    let matchFilter = {};
    if (isAgent || adminMine) {
      matchFilter = { assignedAgent: new mongoose.Types.ObjectId(req.user.id) };
    } else if (isCustomer) {
      matchFilter = { customer: new mongoose.Types.ObjectId(req.user.id) };
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [byStatus, byPriority, byCategory, total, dailyTrend] = await Promise.all([
      Ticket.aggregate([{ $match: matchFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $match: matchFilter }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $match: matchFilter }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      Ticket.countDocuments(matchFilter),
      Ticket.aggregate([
        { $match: { ...matchFilter, createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Admin-only: full agent table with live ticket counts
    let agentTable = [];
    if (isAdmin) {
      agentTable = await Agent.aggregate([
        { $match: { isActive: true } },
        {
          $lookup: {
            from: 'tickets',
            let: { aid: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$assignedAgent', '$$aid'] }, status: { $nin: ['resolved', 'closed'] } } },
            ],
            as: 'openTickets',
          },
        },
        {
          $lookup: {
            from: 'tickets',
            let: { aid: '$_id' },
            pipeline: [{ $match: { $expr: { $eq: ['$assignedAgent', '$$aid'] } } }],
            as: 'allTickets',
          },
        },
        {
          $project: {
            name: 1, email: 1, role: 1, avatarInitials: 1,
            openCount: { $size: '$openTickets' },
            totalCount: { $size: '$allTickets' },
          },
        },
        { $sort: { openCount: -1, name: 1 } },
      ]);
    }

    res.json({
      success: true,
      data: { total, byStatus, byPriority, byCategory, dailyTrend, agentTable },
    });
  } catch (err) {
    next(err);
  }
};
