const Ticket = require('../models/Ticket');
const { generateAIInsight } = require('../utils/aiService');

// ── List tickets with filters & pagination ─────────────────────────
exports.listTickets = async (req, res, next) => {
  try {
    const {
      status,
      priority,
      assignedAgent,
      customer,
      search,
      page = 1,
      limit = 15,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (req.user.role === 'admin') {
      // Admin sees all tickets by default; ?mine=true scopes to their own
      if (req.query.mine === 'true') {
        filter.assignedAgent = req.user.id;
      } else {
        if (assignedAgent) filter.assignedAgent = assignedAgent;
        if (customer) filter.customer = customer;
      }
    } else if (req.user.type === 'customer') {
      filter.customer = req.user.id;
    } else {
      // Regular agent: only their assigned tickets
      filter.assignedAgent = req.user.id;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('customer', 'name email company plan')
        .populate('assignedAgent', 'name email avatarInitials')
        .select('-messages -statusHistory')
        .sort({ [sortBy]: sortDir })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Ticket.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: tickets,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Get single ticket with full details ────────────────────────────
exports.getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('customer', 'name email company plan')
      .populate('assignedAgent', 'name email avatarInitials role')
      .populate('messages.author', 'name email avatarInitials')
      .populate('statusHistory.changedBy', 'name email')
      .populate('aiInsight.editedBy', 'name email');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    // Customers can only view their own tickets
    if (req.user.type === 'customer' && ticket.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// ── Create ticket ──────────────────────────────────────────────────
exports.createTicket = async (req, res, next) => {
  try {
    const { title, description, priority, category, tags } = req.body;

    // Customer creates on their own behalf; agents specify a customer in the body
    const customerId = req.user.type === 'customer' ? req.user.id : req.body.customer;

    const ticket = await Ticket.create({
      title,
      description,
      priority: priority || 'medium',
      category: category || 'other',
      customer: customerId,
      tags: tags || [],
      statusHistory: [{ fromStatus: null, toStatus: 'open', note: 'Ticket created' }],
    });

    await ticket.populate('customer', 'name email company');

    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// ── Update ticket status ───────────────────────────────────────────
exports.updateStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const previousStatus = ticket.status;
    ticket.status = status;

    if (status === 'resolved') ticket.resolvedAt = new Date();
    if (status === 'closed') ticket.closedAt = new Date();

    ticket.statusHistory.push({
      fromStatus: previousStatus,
      toStatus: status,
      changedBy: req.user.type !== 'customer' ? req.user.id : null,
      note: note || '',
    });

    await ticket.save();
    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// ── Update priority (admin only) ──────────────────────────────────
exports.updatePriority = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can change priority' });
    }

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { priority: req.body.priority },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// ── Assign ticket to agent (admin only) ───────────────────────────
exports.assignTicket = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can assign tickets' });
    }

    const { agentId } = req.body;
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { assignedAgent: agentId || null },
      { new: true }
    ).populate('assignedAgent', 'name email avatarInitials');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// ── Add internal comment or message ───────────────────────────────
exports.addMessage = async (req, res, next) => {
  try {
    const { body, authorId, authorModel = 'Agent', isInternal = false } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    // Customers cannot post internal notes
    const internal = req.user.type === 'customer' ? false : isInternal;

    ticket.messages.push({ author: authorId, authorModel, body, isInternal: internal });
    await ticket.save();

    const newMsg = ticket.messages[ticket.messages.length - 1];
    res.status(201).json({ success: true, data: newMsg });
  } catch (err) {
    next(err);
  }
};

// ── Generate (or regenerate) AI insight ───────────────────────────
exports.generateInsight = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate('customer', 'name plan');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const insight = await generateAIInsight(ticket);

    ticket.aiInsight = {
      ...insight,
      isEdited: false,
      editedBy: null,
      editedAt: null,
      generatedAt: new Date(),
    };

    await ticket.save();
    res.json({ success: true, data: ticket.aiInsight });
  } catch (err) {
    next(err);
  }
};

// ── Edit AI insight (agent override) ──────────────────────────────
exports.editInsight = async (req, res, next) => {
  try {
    const { summary, suggestedPriority, sentiment, nextAction } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (!ticket.aiInsight) {
      return res.status(400).json({
        success: false,
        message: 'No AI insight exists for this ticket. Generate one first.',
      });
    }

    if (summary !== undefined) ticket.aiInsight.summary = summary;
    if (suggestedPriority !== undefined) ticket.aiInsight.suggestedPriority = suggestedPriority;
    if (sentiment !== undefined) ticket.aiInsight.sentiment = sentiment;
    if (nextAction !== undefined) ticket.aiInsight.nextAction = nextAction;

    ticket.aiInsight.isEdited = true;
    ticket.aiInsight.editedBy = req.user.type !== 'customer' ? req.user.id : null;
    ticket.aiInsight.editedAt = new Date();

    await ticket.save();
    res.json({ success: true, data: ticket.aiInsight });
  } catch (err) {
    next(err);
  }
};
