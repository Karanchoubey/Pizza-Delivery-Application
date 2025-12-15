import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [params] = useSearchParams();
  const token = params.get('token');

  const submit = async (e) => {
    e.preventDefault();
    const res = await api.post(`/auth/reset-password/${token}`, { password });
    setMessage(res.data.message);
  };

  return (
    <div className="card auth">
      <h2>Reset password</h2>
      {message && <p>{message}</p>}
      <form onSubmit={submit}>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
        />
        <button type="submit">Update</button>
      </form>
    </div>
  );
};

export default ResetPassword;




