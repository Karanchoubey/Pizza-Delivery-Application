import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { loadRazorpay } from '../utils/razorpay';
import { useAuth } from '../context/AuthContext';

const stepOrder = ['base', 'sauce', 'cheese', 'veggie', 'meat'];

const groupByType = (items) =>
  items.reduce((acc, item) => {
    acc[item.type] = acc[item.type] ? [...acc[item.type], item] : [item];
    return acc;
  }, {});

const PizzaBuilder = () => {
  const { user } = useAuth();
  const [inventory, setInventory] = useState({});
  const [selection, setSelection] = useState({
    baseId: '',
    sauceId: '',
    cheeseId: '',
    veggieIds: [],
    meatIds: []
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('/inventory').then((res) => setInventory(groupByType(res.data)));
  }, []);

  const total = useMemo(() => {
    const priceOf = (type, id) => inventory[type]?.find((i) => i._id === id)?.price || 0;
    const veggieTotal = selection.veggieIds.reduce((sum, id) => sum + priceOf('veggie', id), 0);
    const meatTotal = selection.meatIds.reduce((sum, id) => sum + priceOf('meat', id), 0);
    return (
      priceOf('base', selection.baseId) +
      priceOf('sauce', selection.sauceId) +
      priceOf('cheese', selection.cheeseId) +
      veggieTotal +
      meatTotal
    );
  }, [inventory, selection]);

  const toggleMulti = (key, id) => {
    setSelection((prev) => {
      const exists = prev[key].includes(id);
      return {
        ...prev,
        [key]: exists ? prev[key].filter((v) => v !== id) : [...prev[key], id]
      };
    });
  };

  const handlePayment = async () => {
    setLoading(true);
    setMessage('');
    try {
      const { data } = await api.post('/payments/create-order', selection);
      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_123',
        amount: data.razorpayOrder.amount,
        currency: 'INR',
        name: 'Pizza Shop',
        description: 'Custom pizza order',
        order_id: data.razorpayOrder.id,
        handler: async (response) => {
          await api.post('/orders', {
            ...selection,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature
          });
          setMessage('Order placed! Track it in your orders.');
          setSelection({
            baseId: '',
            sauceId: '',
            cheeseId: '',
            veggieIds: [],
            meatIds: []
          });
        },
        prefill: { name: user.fullName, email: user.email }
      });
      rzp.open();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Build your pizza</h2>
      {message && <p className="success">{message}</p>}
      <div className="builder-grid">
        {stepOrder.map((type) => (
          <div key={type}>
            <h4>{type.toUpperCase()}</h4>
            {(inventory[type] || []).map((item) => (
              <label key={item._id} className="option">
                <input
                  type={type === 'veggie' || type === 'meat' ? 'checkbox' : 'radio'}
                  name={type}
                  checked={
                    type === 'veggie' || type === 'meat'
                      ? selection[`${type}Ids`].includes(item._id)
                      : selection[`${type}Id`] === item._id
                  }
                  onChange={() =>
                    type === 'veggie' || type === 'meat'
                      ? toggleMulti(`${type}Ids`, item._id)
                      : setSelection((prev) => ({ ...prev, [`${type}Id`]: item._id }))
                  }
                />
                {item.name} (₹{item.price}) — {item.quantity} left
              </label>
            ))}
          </div>
        ))}
      </div>
      <div className="builder-footer">
        <p>Total: ₹{total}</p>
        <button disabled={loading || !selection.baseId || !selection.sauceId || !selection.cheeseId} onClick={handlePayment}>
          {loading ? 'Processing...' : 'Pay & Place order'}
        </button>
      </div>
    </div>
  );
};

export default PizzaBuilder;




