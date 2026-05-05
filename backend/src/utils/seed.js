require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Agent = require('../models/Agent');
const Customer = require('../models/Customer');
const Ticket = require('../models/Ticket');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([Agent.deleteMany(), Customer.deleteMany(), Ticket.deleteMany()]);
  console.log('Cleared existing data');

  // Hash a shared demo password for all seed users
  const demoHash = await bcrypt.hash('password123', 12);

  // Seed Agents
  const agents = await Agent.insertMany([
    { name: 'Priya Sharma', email: 'priya@support.com', password: demoHash, role: 'admin' },
    { name: 'Rahul Mehta', email: 'rahul@support.com', password: demoHash, role: 'agent' },
    { name: 'Ananya Joshi', email: 'ananya@support.com', password: demoHash, role: 'agent' },
    { name: 'Vikram Nair', email: 'vikram@support.com', password: demoHash, role: 'agent' },
  ]);
  console.log(`Seeded ${agents.length} agents`);

  // Seed Customers
  const customers = await Customer.insertMany([
    { name: 'Aditya Kumar', email: 'aditya@techcorp.com', password: demoHash, company: 'TechCorp India', plan: 'enterprise' },
    { name: 'Sneha Pillai', email: 'sneha@startupx.io', password: demoHash, company: 'StartupX', plan: 'pro' },
    { name: 'Rohan Desai', email: 'rohan@freelance.com', password: demoHash, company: null, plan: 'starter' },
    { name: 'Meera Bhat', email: 'meera@bigcorp.com', password: demoHash, company: 'BigCorp Ltd', plan: 'enterprise' },
    { name: 'Arjun Rao', email: 'arjun@newbiz.com', password: demoHash, company: 'NewBiz', plan: 'free' },
  ]);
  console.log(`Seeded ${customers.length} customers`);

  // Seed Tickets
  const tickets = [
    {
      title: 'Cannot access billing invoices after plan upgrade',
      description: 'I upgraded to the Pro plan yesterday but I still cannot see my invoices in the billing section. The page just shows a spinner. This is urgent as I need them for accounting.',
      status: 'open',
      priority: 'high',
      category: 'billing',
      customer: customers[0]._id,
      assignedAgent: agents[0]._id,
      messages: [
        { author: customers[0]._id, authorModel: 'Customer', body: 'Please help, I need my invoices urgently.', isInternal: false },
        { author: agents[0]._id, authorModel: 'Agent', body: 'Reproducing the issue on our end. Will update shortly.', isInternal: true },
      ],
      aiInsight: {
        summary: 'Customer cannot access billing invoices after plan upgrade. Likely a permission sync issue post-upgrade.',
        suggestedPriority: 'high',
        sentiment: 'frustrated',
        nextAction: 'Check billing service logs for plan upgrade event and verify invoice access permissions.',
        modelUsed: 'mock',
        generatedAt: new Date(),
      },
    },
    {
      title: 'API rate limiting too aggressive on free tier',
      description: 'Our integration keeps hitting 429 errors even when making fewer than 100 requests per hour. The docs say the limit is 1000/hour for free tier.',
      status: 'in_progress',
      priority: 'medium',
      category: 'technical',
      customer: customers[1]._id,
      assignedAgent: agents[1]._id,
      messages: [
        { author: customers[1]._id, authorModel: 'Customer', body: 'This has been happening for 3 days now.', isInternal: false },
      ],
    },
    {
      title: 'Password reset email not arriving',
      description: 'I tried resetting my password 5 times in the last 2 hours. None of the emails have arrived. I checked spam.',
      status: 'open',
      priority: 'high',
      category: 'account',
      customer: customers[2]._id,
      assignedAgent: null,
    },
    {
      title: 'Request: Dark mode for dashboard',
      description: 'Would really love a dark mode option. My eyes hurt after long sessions. Please consider adding this.',
      status: 'waiting',
      priority: 'low',
      category: 'feature_request',
      customer: customers[3]._id,
      assignedAgent: agents[2]._id,
    },
    {
      title: 'Data export takes too long and times out',
      description: 'When I try to export more than 10,000 records, the export job times out after 30 seconds. This makes the feature unusable for our enterprise reporting needs.',
      status: 'open',
      priority: 'critical',
      category: 'technical',
      customer: customers[3]._id,
      assignedAgent: agents[0]._id,
    },
    {
      title: 'Wrongly charged twice for subscription',
      description: 'I can see two identical charges of ₹4,999 on my credit card statement for this month. Please refund one immediately.',
      status: 'resolved',
      priority: 'high',
      category: 'billing',
      customer: customers[4]._id,
      assignedAgent: agents[3]._id,
      resolvedAt: new Date(),
      aiInsight: {
        summary: 'Customer was charged twice for subscription. Duplicate charge needs investigation and refund.',
        suggestedPriority: 'high',
        sentiment: 'angry',
        nextAction: 'Verify duplicate charge in Stripe dashboard and initiate refund. Follow up with customer.',
        modelUsed: 'mock',
        generatedAt: new Date(),
      },
    },
  ];

  // Add status history to each ticket
  const ticketsWithHistory = tickets.map((t) => ({
    ...t,
    statusHistory: [
      { fromStatus: null, toStatus: 'open', note: 'Ticket created' },
      ...(t.status !== 'open'
        ? [{ fromStatus: 'open', toStatus: t.status, changedBy: t.assignedAgent, note: 'Status updated' }]
        : []),
    ],
  }));

  for (const ticketData of ticketsWithHistory) {
    const ticket = new Ticket(ticketData);
    await ticket.save();
  }
  console.log(`Seeded ${ticketsWithHistory.length} tickets`);

  await mongoose.disconnect();
  console.log('Seed complete ✅');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
