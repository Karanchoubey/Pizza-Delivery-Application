import { useEffect, useState } from 'react';
import api from '../api';
import { io } from 'socket.io-client';

const emptyForm = { name: '', type: 'base', price: 100, quantity: 50 };

const Admin = () => {
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = () => {
    api.get('/inventory').then((res) => setItems(res.data));
    api.get('/orders').then((res) => setOrders(res.data));
  };

  useEffect(() => {
    load();
    const socket = io(import.meta.env.VITE_API_BASE || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('token') }
    });
    socket.on('order:new', () => load());
    return () => socket.disconnect();
  }, []);

  const saveItem = async () => {
    if (editingId) {
      await api.put(`/inventory/${editingId}`, form);
    } else {
      await api.post('/inventory', form);
    }
    setForm(emptyForm);
    setEditingId(null);
    load();
  };

  const editItem = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      type: item.type,
      price: item.price,
      quantity: item.quantity
    });
  };

  const deleteItem = async (id) => {
    await api.delete(`/inventory/${id}`);
    load();
  };

  const updateStatus = async (id, status) => {
    await api.put(`/orders/${id}/status`, { status });
    load();
  };

  return (
    <div className="grid">
      <div className="card">
        <h2>Inventory</h2>
        <div className="form-row">
          <input
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="base">Base</option>
            <option value="sauce">Sauce</option>
            <option value="cheese">Cheese</option>
            <option value="veggie">Veggie</option>
            <option value="meat">Meat</option>
          </select>
          <input
            type="number"
            placeholder="Price"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
          />
          <input
            type="number"
            placeholder="Qty"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          />
          <button onClick={saveItem}>{editingId ? 'Update' : 'Add'}</button>
          {editingId && <button onClick={() => setEditingId(null)}>Cancel</button>}
        </div>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Price</th>
              <th>Qty</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{item.type}</td>
                <td>{item.price}</td>
                <td>{item.quantity}</td>
                <td>
                  <button onClick={() => editItem(item)}>Edit</button>
                  <button onClick={() => deleteItem(item._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h2>Orders</h2>
        {orders.map((order) => (
          <div key={order._id} className="order">
            <p>{order.user?.fullName}</p>
            <p>{order.base?.name}</p>
            <p>Status: {order.status}</p>
            <select value={order.status} onChange={(e) => updateStatus(order._id, e.target.value)}>
              <option value="Order Received">Order Received</option>
              <option value="In the Kitchen">In the Kitchen</option>
              <option value="Sent to Delivery">Sent to Delivery</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Admin;

