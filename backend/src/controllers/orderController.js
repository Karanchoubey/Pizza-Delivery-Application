const crypto = require('crypto');
const Order = require('../models/Order');
const InventoryItem = require('../models/InventoryItem');
const { getRazorpayInstance } = require('../config/razorpay');
const { emitToUser } = require('../services/socket');
const { checkLowStock } = require('../services/lowStockJob');

const fetchItem = async (id) => {
  const item = await InventoryItem.findById(id);
  if (!item) throw new Error('Item not found');
  if (item.quantity <= 0) throw new Error(`${item.name} out of stock`);
  return item;
};

const buildSelection = async ({ baseId, sauceId, cheeseId, veggieIds = [], meatIds = [] }) => {
  const base = await fetchItem(baseId);
  const sauce = await fetchItem(sauceId);
  const cheese = await fetchItem(cheeseId);
  const veggies = await Promise.all(veggieIds.map(fetchItem));
  const meats = await Promise.all(meatIds.map(fetchItem));

  const total =
    base.price +
    sauce.price +
    cheese.price +
    veggies.reduce((s, i) => s + i.price, 0) +
    meats.reduce((s, i) => s + i.price, 0);

  return {
    base,
    sauce,
    cheese,
    veggies,
    meats,
    total
  };
};

const createRazorpayOrder = async (req, res) => {
  const { baseId, sauceId, cheeseId, veggieIds, meatIds } = req.body;
  try {
    const { base, sauce, cheese, veggies, meats, total } = await buildSelection({
      baseId,
      sauceId,
      cheeseId,
      veggieIds,
      meatIds
    });

    const instance = getRazorpayInstance();
    const options = {
      amount: Math.round(total * 100),
      currency: 'INR',
      receipt: `pizza_${Date.now()}`
    };

    const order = await instance.orders.create(options);

    res.json({
      razorpayOrder: order,
      total,
      selection: {
        base,
        sauce,
        cheese,
        veggies,
        meats
      }
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const confirmOrder = async (req, res) => {
  const {
    razorpayPaymentId,
    razorpayOrderId,
    razorpaySignature,
    baseId,
    sauceId,
    cheeseId,
    veggieIds,
    meatIds
  } = req.body;

  try {
    const instance = getRazorpayInstance();
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', instance.key_secret)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      return res.status(400).json({ message: 'Payment signature mismatch' });
    }

    const { base, sauce, cheese, veggies, meats, total } = await buildSelection({
      baseId,
      sauceId,
      cheeseId,
      veggieIds,
      meatIds
    });

    const order = await Order.create({
      user: req.user._id,
      base: { item: base._id, name: base.name, price: base.price },
      sauce: { item: sauce._id, name: sauce.name, price: sauce.price },
      cheese: { item: cheese._id, name: cheese.name, price: cheese.price },
      veggies: veggies.map((i) => ({ item: i._id, name: i.name, price: i.price })),
      meats: meats.map((i) => ({ item: i._id, name: i.name, price: i.price })),
      totalAmount: total,
      razorpayOrderId,
      paymentId: razorpayPaymentId,
      paymentStatus: 'paid'
    });

    const updates = [
      { id: base._id, count: 1 },
      { id: sauce._id, count: 1 },
      { id: cheese._id, count: 1 },
      ...veggies.map((v) => ({ id: v._id, count: 1 })),
      ...meats.map((m) => ({ id: m._id, count: 1 }))
    ];

    await Promise.all(
      updates.map((u) =>
        InventoryItem.findByIdAndUpdate(u.id, { $inc: { quantity: -u.count } })
      )
    );

    emitToUser(req.io, req.user._id, 'order:created', { orderId: order._id, status: order.status });
    req.io.emit('order:new', order);
    checkLowStock().catch((err) => console.error('Low stock check failed', err));

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const listMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
};

const listAllOrders = async (_req, res) => {
  const orders = await Order.find().populate('user', 'fullName email').sort({ createdAt: -1 });
  res.json(orders);
};

const updateStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['Order Received', 'In the Kitchen', 'Sent to Delivery'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  order.status = status;
  await order.save();

  emitToUser(req.io, order.user, 'order:status', { orderId: order._id, status: order.status });

  res.json(order);
};

module.exports = { createRazorpayOrder, confirmOrder, listMyOrders, listAllOrders, updateStatus };

