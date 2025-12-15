const express = require('express');
const { createItem, listItems, updateItem, deleteItem } = require('../controllers/inventoryController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, listItems);
router.post('/', protect, requireRole('admin'), createItem);
router.put('/:id', protect, requireRole('admin'), updateItem);
router.delete('/:id', protect, requireRole('admin'), deleteItem);

module.exports = router;




