const express = require('express');
const { createRazorpayOrder } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/create-order', protect, createRazorpayOrder);

module.exports = router;




