const mongoose = require('mongoose');

const selectionSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
    name: String,
    price: Number
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    base: selectionSchema,
    sauce: selectionSchema,
    cheese: selectionSchema,
    veggies: [selectionSchema],
    meats: [selectionSchema],
    totalAmount: { type: Number, required: true },
    razorpayOrderId: String,
    paymentId: String,
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    status: {
      type: String,
      enum: ['Order Received', 'In the Kitchen', 'Sent to Delivery'],
      default: 'Order Received'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);




