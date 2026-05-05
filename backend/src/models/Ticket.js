const mongoose = require('mongoose');

// ── Subdocuments ────────────────────────────────────────────────────

const messageSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'messages.authorModel',
      required: true,
    },
    authorModel: {
      type: String,
      enum: ['Agent', 'Customer'],
      required: true,
    },
    body: {
      type: String,
      required: [true, 'Message body is required'],
      trim: true,
    },
    isInternal: {
      // Internal note visible only to agents
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    fromStatus: {
      type: String,
      enum: ['open', 'in_progress', 'waiting', 'resolved', 'closed'],
    },
    toStatus: {
      type: String,
      enum: ['open', 'in_progress', 'waiting', 'resolved', 'closed'],
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
    },
    note: { type: String, trim: true },
  },
  { timestamps: true }
);

const aiInsightSchema = new mongoose.Schema(
  {
    summary: { type: String },
    suggestedPriority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
    },
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'frustrated', 'angry'],
    },
    nextAction: { type: String },
    // Agents can override/edit AI suggestions
    isEdited: { type: Boolean, default: false },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent' },
    editedAt: { type: Date },
    // Track model used & version for audit/debugging
    modelUsed: { type: String, default: 'mock' },
    generatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// ── Main Ticket Schema ───────────────────────────────────────────────

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'waiting', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    category: {
      type: String,
      enum: ['billing', 'technical', 'account', 'feature_request', 'other'],
      default: 'other',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
      default: null,
    },
    messages: [messageSchema],
    statusHistory: [statusHistorySchema],
    aiInsight: aiInsightSchema,
    tags: [{ type: String, trim: true }],
    resolvedAt: { type: Date },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

// ── Auto-generate ticket number ─────────────────────────────────────
ticketSchema.pre('save', async function (next) {
  if (!this.ticketNumber) {
    const count = await mongoose.model('Ticket').countDocuments();
    this.ticketNumber = `TKT-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

// ── Indexes for list/filter performance ────────────────────────────
ticketSchema.index({ status: 1, createdAt: -1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ customer: 1 });
ticketSchema.index({ assignedAgent: 1 });
ticketSchema.index({ ticketNumber: 1 });
// Text index for search
ticketSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Ticket', ticketSchema);
