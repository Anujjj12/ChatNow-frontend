import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const VerifyEmail = () => {
  const { user, sendVerification, confirmVerification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  const [email, setEmail] = useState(user?.email || params.get('email') || '');
  const [code, setCode] = useState(params.get('code') || '');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If link contains email and code, auto-confirm
    const qpEmail = params.get('email');
    const qpCode = params.get('code');
    if (qpEmail && qpCode) {
      (async () => {
        setLoading(true);
        const res = await confirmVerification({ email: qpEmail, code: qpCode });
        setLoading(false);
        if (res.success) {
          navigate('/');
        } else {
          setStatus(res.message || 'Invalid or expired link');
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSend = async () => {
    setStatus('');
    setLoading(true);
    const res = await sendVerification(email || undefined);
    setLoading(false);
    setStatus(res.success ? 'Verification code sent.' : (res.message || 'Failed to send code'));
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setStatus('');
    setLoading(true);
    const res = await confirmVerification({ email: email || undefined, code });
    setLoading(false);
    if (res.success) {
      navigate('/');
    } else {
      setStatus(res.message || 'Invalid code');
    }
  };

  return (
    <>
      <Navbar />
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Verify your email</h1>
        {!user?.email && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="your@email.com"
            />
          </div>
        )}
        <div className="flex gap-2 mb-6">
          <button
            onClick={handleSend}
            disabled={loading || (!email && !user?.email)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send code'}
          </button>
        </div>
        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Verification code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Enter the 6-digit code"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>
        {status && (
          <p className="mt-4 text-sm text-gray-700">{status}</p>
        )}
      </div>
    </>
  );
};

export default VerifyEmail;
