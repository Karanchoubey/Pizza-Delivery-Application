const InventoryItem = require('../models/InventoryItem');

const createItem = async (req, res) => {
  const item = await InventoryItem.create(req.body);
  res.status(201).json(item);
};

const listItems = async (_req, res) => {
  const items = await InventoryItem.find().sort({ type: 1, name: 1 });
  res.json(items);
};

const updateItem = async (req, res) => {
  const { id } = req.params;
  const item = await InventoryItem.findByIdAndUpdate(id, req.body, { new: true });
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(item);
};

const deleteItem = async (req, res) => {
  const { id } = req.params;
  const item = await InventoryItem.findByIdAndDelete(id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json({ message: 'Deleted' });
};

module.exports = { createItem, listItems, updateItem, deleteItem };




