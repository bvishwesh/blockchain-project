import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Web3Provider } from './contexts/Web3Context';
import LoginPage from './components/LoginPage';
import AdminPanel from './components/AdminPanel';
import ManufacturerPanel from './components/ManufacturerPanel';
import ScannerPanel from './components/ScannerPanel';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('scanner');

  // Check if user is logged in on app start
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
    if (user.role === 'admin') {
      setActiveTab('admin');
    } else if (user.role === 'manufacturer') {
      setActiveTab('manufacturer');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    setActiveTab('scanner');
  };

  const getTabs = () => {
    const baseTabs = [
      { id: 'scanner', label: 'Product Scanner', icon: '📱' }
    ];

    if (currentUser?.role === 'admin') {
      baseTabs.push({ id: 'admin', label: 'Admin Panel', icon: '👨‍💼' });
    }

    if (currentUser?.role === 'manufacturer' && currentUser?.approved) {
      baseTabs.push({ id: 'manufacturer', label: 'Manufacturer', icon: '🏭' });
    }

    return baseTabs;
  };

  if (!currentUser && (activeTab === 'admin' || activeTab === 'manufacturer')) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <Web3Provider>
      <div className="container">
        <motion.div 
          className="header"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1> Fake Product Detection</h1>
          <p>Blockchain-powered product authenticity verification</p>
          
          {currentUser && (
            <div className="user-info">
              <span>Welcome, {currentUser.username} ({currentUser.role})</span>
              <button className="btn-logout" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </motion.div>

        <motion.div 
          className="nav-tabs"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {getTabs().map((tab) => (
            <button
              key={tab.id}
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span style={{ marginRight: '8px' }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
          
          {!currentUser && (
            <button
              className="nav-tab"
              onClick={() => setActiveTab('login')}
            >
              <span style={{ marginRight: '8px' }}></span>
              Login
            </button>
          )}
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4 }}
            className="card"
          >
            {activeTab === 'login' && (
              <LoginPage onLogin={handleLogin} />
            )}
            {activeTab === 'admin' && currentUser?.role === 'admin' && (
              <AdminPanel currentUser={currentUser} />
            )}
            {activeTab === 'manufacturer' && currentUser?.role === 'manufacturer' && currentUser?.approved && (
              <ManufacturerPanel currentUser={currentUser} />
            )}
            {activeTab === 'scanner' && (
              <ScannerPanel />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Web3Provider>
  );
}

export default App;