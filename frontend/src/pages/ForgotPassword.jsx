import { useState } from 'react';
import api from '../api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const res = await api.post('/auth/forgot-password', { email });
    setMessage(res.data.message);
  };

  return (
    <div className="card auth">
      <h2>Forgot password</h2>
      {message && <p>{message}</p>}
      <form onSubmit={submit}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <button type="submit">Send reset link</button>
      </form>
    </div>
  );
};

export default ForgotPassword;




