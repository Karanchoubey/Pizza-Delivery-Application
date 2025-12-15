import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const [message, setMessage] = useState('Verifying...');
  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setMessage('Missing token');
      return;
    }
    api
      .get(`/auth/verify-email/${token}`)
      .then(() => setMessage('Email verified, you can log in now.'))
      .catch(() => setMessage('Verification failed or expired.'));
  }, [params]);

  return (
    <div className="card">
      <h2>Email Verification</h2>
      <p>{message}</p>
    </div>
  );
};

export default VerifyEmail;




