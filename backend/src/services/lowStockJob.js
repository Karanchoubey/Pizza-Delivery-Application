const cron = require('node-cron');
const InventoryItem = require('../models/InventoryItem');
const { sendEmail } = require('../utils/email');

const checkLowStock = async () => {
  const threshold = Number(process.env.LOW_STOCK_THRESHOLD || 20);
  const criticalTypes = ['base'];
  const lowItems = await InventoryItem.find({
    type: { $in: criticalTypes },
    quantity: { $lt: threshold }
  });

  if (!lowItems.length) return;

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn('ADMIN_EMAIL not configured; skipping low stock email');
    return;
  }

  const lines = lowItems.map((item) => `${item.name} (${item.quantity} left)`).join('\n');
  await sendEmail({
    to: adminEmail,
    subject: 'Low stock alert - Pizza Shop',
    text: `The following critical items are low:\n${lines}`
  });
};

const scheduleLowStockJob = () => {
  // runs hourly
  cron.schedule('0 * * * *', () => {
    checkLowStock().catch((err) => console.error('Low stock job failed', err));
  });
};

module.exports = { scheduleLowStockJob, checkLowStock };




