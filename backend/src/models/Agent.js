const mongoose = require('mongoose');

const agentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Agent name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['agent', 'admin'],
      default: 'agent',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatarInitials: {
      type: String,
    },
  },
  { timestamps: true }
);

// Derive initials before save
agentSchema.pre('save', function (next) {
  if (!this.avatarInitials) {
    const parts = this.name.trim().split(' ');
    this.avatarInitials =
      parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : parts[0].slice(0, 2).toUpperCase();
  }
  next();
});

// email already indexed via unique:true above
agentSchema.index({ isActive: 1 });

module.exports = mongoose.model('Agent', agentSchema);
