import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get('/orders/me').then((res) => setOrders(res.data));
  }, []);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_BASE || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('token') }
    });
    socket.on('order:status', (payload) => {
      setOrders((prev) =>
        prev.map((o) => (o._id === payload.orderId ? { ...o, status: payload.status } : o))
      );
    });
    return () => socket.disconnect();
  }, []);

  return (
    <div className="card">
      <h2>My Orders</h2>
      {!orders.length && <p>No orders yet.</p>}
      {orders.map((order) => (
        <div key={order._id} className="order">
          <p>
            <strong>Status:</strong> {order.status}
          </p>
          <p>
            {order.base?.name} / {order.sauce?.name} / {order.cheese?.name}
          </p>
          <p>
            Veggies: {order.veggies?.map((v) => v.name).join(', ') || 'None'} | Meat:{' '}
            {order.meats?.map((m) => m.name).join(', ') || 'None'}
          </p>
          <p>Total: ₹{order.totalAmount}</p>
        </div>
      ))}
    </div>
  );
};

export default Orders;




