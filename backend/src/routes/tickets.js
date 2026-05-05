const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const tc = require('../controllers/ticketController');

// All ticket routes require a valid token
router.use(auth);

// List tickets
router.get('/', tc.listTickets);

// Get single ticket
router.get(
  '/:id',
  param('id').isMongoId().withMessage('Invalid ticket ID'),
  validate,
  tc.getTicket
);

// Create ticket
router.post(
  '/',
  [
    body('title').notEmpty().withMessage('Title is required').trim(),
    body('description').notEmpty().withMessage('Description is required').trim(),
    // customer is required in body only when an agent/admin creates the ticket
    body('customer')
      .if((value, { req }) => req.user.type !== 'customer')
      .isMongoId().withMessage('Valid customer ID is required'),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('category')
      .optional()
      .isIn(['billing', 'technical', 'account', 'feature_request', 'other']),
  ],
  validate,
  tc.createTicket
);

// Update status (agents/admins only)
router.patch(
  '/:id/status',
  [
    param('id').isMongoId(),
    body('status')
      .isIn(['open', 'in_progress', 'waiting', 'resolved', 'closed'])
      .withMessage('Invalid status'),
  ],
  validate,
  tc.updateStatus
);

// Assign ticket (agents/admins only)
router.patch(
  '/:id/assign',
  [param('id').isMongoId()],
  validate,
  tc.assignTicket
);

// Update priority (admin only)
router.patch(
  '/:id/priority',
  [
    param('id').isMongoId(),
    body('priority').isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid priority'),
  ],
  validate,
  tc.updatePriority
);

// Add message / internal comment
router.post(
  '/:id/messages',
  [
    param('id').isMongoId(),
    body('body').notEmpty().withMessage('Message body is required'),
    body('authorId').isMongoId().withMessage('Valid author ID required'),
    body('authorModel').optional().isIn(['Agent', 'Customer']),
    body('isInternal').optional().isBoolean(),
  ],
  validate,
  tc.addMessage
);

// Generate AI insight
router.post('/:id/ai-insight', param('id').isMongoId(), validate, tc.generateInsight);

// Edit AI insight
router.patch(
  '/:id/ai-insight',
  [param('id').isMongoId()],
  validate,
  tc.editInsight
);

module.exports = router;
