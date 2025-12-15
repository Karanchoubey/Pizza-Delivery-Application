const express = require('express');
const {
  confirmOrder,
  listMyOrders,
  listAllOrders,
  updateStatus
} = require('../controllers/orderController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, confirmOrder);
router.get('/me', protect, listMyOrders);
router.get('/', protect, requireRole('admin'), listAllOrders);
router.put('/:id/status', protect, requireRole('admin'), updateStatus);

module.exports = router;




