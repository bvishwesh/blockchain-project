import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useWeb3 } from '../contexts/Web3Context';

function LoginPage({ onLogin }) {
  const [loginMode, setLoginMode] = useState('login'); // 'login' or 'register'
  const [userType, setUserType] = useState('manufacturer'); // 'admin' or 'manufacturer'
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    companyName: '',
    walletAddress: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  const { connectWallet, account, isConnected } = useWeb3();

  // Mock database - in real app, this would be a backend API
  const getUsers = () => {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [
      // Default admin account
      {
        id: 1,
        username: 'admin',
        password: 'admin123',
        email: 'admin@system.com',
        role: 'admin',
        approved: true
      }
    ];
  };

  const saveUsers = (users) => {
    localStorage.setItem('users', JSON.stringify(users));
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const users = getUsers();
    const user = users.find(u =>
      u.username === formData.username &&
      u.password === formData.password
    );

    if (user) {
      if (user.role === 'manufacturer' && !user.approved) {
        setMessage({
          type: 'error',
          text: 'Your manufacturer account is pending admin approval.'
        });
        return;
      }

      setMessage({ type: 'success', text: 'Login successful!' });
      setTimeout(() => onLogin(user), 1000);
    } else {
      setMessage({ type: 'error', text: 'Invalid username or password.' });
    }
  };

  const handleConnectWallet = async () => {
    try {
      await connectWallet();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to connect wallet' });
    }
  };

  // Update wallet address when account changes
  React.useEffect(() => {
    if (account && loginMode === 'register' && userType === 'manufacturer') {
      setFormData(prev => ({ ...prev, walletAddress: account }));
    }
  }, [account, loginMode, userType]);

  const handleRegister = (e) => {
    e.preventDefault();

    if (!formData.username || !formData.password || !formData.email) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    if (userType === 'manufacturer' && !formData.companyName) {
      setMessage({ type: 'error', text: 'Company name is required for manufacturers.' });
      return;
    }

    if (userType === 'manufacturer' && !formData.walletAddress) {
      setMessage({ type: 'error', text: 'Wallet address is required for manufacturers to enable blockchain features.' });
      return;
    }

    const users = getUsers();

    // Check if username already exists
    if (users.find(u => u.username === formData.username)) {
      setMessage({ type: 'error', text: 'Username already exists.' });
      return;
    }

    // Check if email already exists
    if (users.find(u => u.email === formData.email)) {
      setMessage({ type: 'error', text: 'Email already exists.' });
      return;
    }

    const newUser = {
      id: users.length + 1,
      username: formData.username,
      password: formData.password,
      email: formData.email,
      companyName: formData.companyName || '',
      walletAddress: formData.walletAddress || '',
      role: userType,
      approved: userType === 'admin' ? true : false, // Admins auto-approved, manufacturers need approval
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    if (userType === 'manufacturer') {
      setMessage({
        type: 'success',
        text: 'Registration successful! Your account is pending admin approval.'
      });
    } else {
      setMessage({
        type: 'success',
        text: 'Admin account created successfully! You can now login.'
      });
    }

    // Reset form
    setFormData({
      username: '',
      password: '',
      email: '',
      companyName: '',
      walletAddress: ''
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
        {loginMode === 'login' ? ' Login' : ' Register'}
      </h2>

      {message.text && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      <div className="login-mode-tabs" style={{ marginBottom: '20px' }}>
        <button
          className={`mode-tab ${loginMode === 'login' ? 'active' : ''}`}
          onClick={() => {
            setLoginMode('login');
            setMessage({ type: '', text: '' });
          }}
        >
          Login
        </button>
        <button
          className={`mode-tab ${loginMode === 'register' ? 'active' : ''}`}
          onClick={() => {
            setLoginMode('register');
            setMessage({ type: '', text: '' });
          }}
        >
          Register
        </button>
      </div>

      {loginMode === 'register' && (
        <div className="user-type-selection" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600' }}>
            Register as:
          </label>
          <div style={{ display: 'flex', gap: '15px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="radio"
                name="userType"
                value="manufacturer"
                checked={userType === 'manufacturer'}
                onChange={(e) => setUserType(e.target.value)}
                style={{ marginRight: '8px' }}
              />
              Manufacturer
            </label>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="radio"
                name="userType"
                value="admin"
                checked={userType === 'admin'}
                onChange={(e) => setUserType(e.target.value)}
                style={{ marginRight: '8px' }}
              />
              Admin
            </label>
          </div>
        </div>
      )}

      <form onSubmit={loginMode === 'login' ? handleLogin : handleRegister}>
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            name="username"
            value={formData.username}
            onChange={handleInputChange}
            placeholder="Enter username"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            placeholder="Enter password"
            required
          />
        </div>

        {loginMode === 'register' && (
          <>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter email address"
                required
              />
            </div>

            {userType === 'manufacturer' && (
              <>
                <div className="form-group">
                  <label htmlFor="companyName">Company Name</label>
                  <input
                    type="text"
                    id="companyName"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleInputChange}
                    placeholder="Enter company name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="walletAddress">Wallet Address (for blockchain features)</label>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="text"
                      id="walletAddress"
                      name="walletAddress"
                      value={formData.walletAddress}
                      onChange={handleInputChange}
                      placeholder="Connect wallet or enter address manually"
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleConnectWallet}
                      style={{ whiteSpace: 'nowrap', padding: '8px 12px' }}
                    >
                      {isConnected ? '✅ Connected' : 'Connect Wallet'}
                    </button>
                  </div>
                  <small style={{ color: '#666', fontSize: '0.85em' }}>
                    Required for blockchain authorization. You can connect your wallet or enter the address manually.
                  </small>
                </div>
              </>
            )}
          </>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          {loginMode === 'login' ? 'Login' : 'Register'}
        </button>
      </form>

      {loginMode === 'login' && (
        <div style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}>
          <p><strong>Demo Credentials:</strong></p>
          <p>Admin: username: <code>admin</code>, password: <code>admin123</code></p>
        </div>
      )}
    </motion.div>
  );
}

export default LoginPage;