import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useWeb3 } from '../contexts/Web3Context';
import Web3Connection from './Web3Connection';

function AdminPanel({ currentUser }) {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [approvedManufacturers, setApprovedManufacturers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  
  const { isConnected, authorizeManufacturer, CONTRACT_ADDRESS, account, contract } = useWeb3();
  const [contractOwner, setContractOwner] = useState(null);
  const [isOwner, setIsOwner] = useState(false);

  const getUsers = () => {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
  };

  const saveUsers = (users) => {
    localStorage.setItem('users', JSON.stringify(users));
  };

  const getProducts = () => {
    const products = localStorage.getItem('products');
    return products ? JSON.parse(products) : [];
  };

  const loadData = () => {
    const users = getUsers();
    const products = getProducts();
    
    const pending = users.filter(u => u.role === 'manufacturer' && !u.approved);
    const approved = users.filter(u => u.role === 'manufacturer' && u.approved);
    
    setPendingRequests(pending);
    setApprovedManufacturers(approved);
    setAllProducts(products);
  };

  // Check if connected account is contract owner
  useEffect(() => {
    const checkOwnership = async () => {
      if (isConnected && contract && account) {
        try {
          const owner = await contract.owner();
          setContractOwner(owner);
          setIsOwner(account.toLowerCase() === owner.toLowerCase());
        } catch (error) {
          console.error('Error checking contract owner:', error);
          setContractOwner(null);
          setIsOwner(false);
        }
      } else {
        setContractOwner(null);
        setIsOwner(false);
      }
    };

    checkOwnership();
  }, [isConnected, contract, account]);

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveManufacturer = async (userId) => {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) return;
    
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      // First approve locally
      users[userIndex].approved = true;
      users[userIndex].approvedAt = new Date().toISOString();
      users[userIndex].approvedBy = currentUser.username;
      
      // If blockchain is connected, also authorize on blockchain
      if (isConnected && CONTRACT_ADDRESS && users[userIndex].walletAddress) {
        try {
          console.log('Attempting to authorize:', users[userIndex].walletAddress);
          console.log('Connected account:', account);
          console.log('Is owner:', isOwner);
          console.log('Contract address:', CONTRACT_ADDRESS);
          
          const tx = await authorizeManufacturer(users[userIndex].walletAddress);
          users[userIndex].blockchainAuthorized = true;
          users[userIndex].authorizationTx = tx.hash;
          
          setMessage({ 
            type: 'success', 
            text: `Manufacturer ${users[userIndex].username} approved locally and authorized on blockchain! TX: ${tx.hash.slice(0, 10)}...` 
          });
        } catch (blockchainError) {
          console.error('Blockchain authorization failed:', blockchainError);
          
          let errorMessage = 'Blockchain authorization failed: ';
          if (blockchainError.message.includes('Only owner can call this function')) {
            errorMessage += 'You are not the contract owner. Please connect with the owner wallet.';
          } else if (blockchainError.message.includes('user rejected')) {
            errorMessage += 'Transaction was rejected in MetaMask.';
          } else if (blockchainError.message.includes('insufficient funds')) {
            errorMessage += 'Insufficient ETH for gas fees.';
          } else {
            errorMessage += blockchainError.message;
          }
          
          setMessage({ 
            type: 'error', 
            text: errorMessage
          });
        }
      } else {
        setMessage({ 
          type: 'success', 
          text: `Manufacturer ${users[userIndex].username} approved locally. Connect wallet to authorize on blockchain.` 
        });
      }
      
      saveUsers(users);
      loadData();
      
    } catch (error) {
      console.error('Error approving manufacturer:', error);
      setMessage({ 
        type: 'error', 
        text: 'Failed to approve manufacturer. Please try again.' 
      });
    } finally {
      setLoading(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const handleRejectManufacturer = (userId) => {
    const users = getUsers();
    const filteredUsers = users.filter(u => u.id !== userId);
    
    saveUsers(filteredUsers);
    loadData();
    
    setMessage({ 
      type: 'success', 
      text: 'Manufacturer request has been rejected and removed.' 
    });
    
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleBlockchainAuthorize = async (userId) => {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1 || !users[userIndex].walletAddress) return;
    
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      console.log('Manual authorization attempt:');
      console.log('- Manufacturer address:', users[userIndex].walletAddress);
      console.log('- Connected account:', account);
      console.log('- Is owner:', isOwner);
      console.log('- Contract:', contract);
      
      const tx = await authorizeManufacturer(users[userIndex].walletAddress);
      users[userIndex].blockchainAuthorized = true;
      users[userIndex].authorizationTx = tx.hash;
      
      saveUsers(users);
      loadData();
      
      setMessage({ 
        type: 'success', 
        text: `${users[userIndex].username} authorized on blockchain! TX: ${tx.hash.slice(0, 10)}...` 
      });
      
    } catch (error) {
      console.error('Error authorizing on blockchain:', error);
      
      let errorMessage = 'Failed to authorize on blockchain: ';
      if (error.message.includes('Only owner can call this function')) {
        errorMessage += 'You are not the contract owner. Please connect with the owner wallet.';
      } else if (error.message.includes('user rejected')) {
        errorMessage += 'Transaction was rejected in MetaMask.';
      } else if (error.message.includes('insufficient funds')) {
        errorMessage += 'Insufficient ETH for gas fees.';
      } else {
        errorMessage += error.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage
      });
    } finally {
      setLoading(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const handleRevokeAccess = (userId) => {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
      users[userIndex].approved = false;
      users[userIndex].revokedAt = new Date().toISOString();
      users[userIndex].revokedBy = currentUser.username;
      
      saveUsers(users);
      loadData();
      
      setMessage({ 
        type: 'success', 
        text: `Access revoked for ${users[userIndex].username}` 
      });
      
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
        👨‍💼 Admin Panel
      </h2>

      <Web3Connection />

      <div className="admin-info" style={{ 
        background: isConnected && CONTRACT_ADDRESS ? 'rgba(34,197,94,0.1)' : 'rgba(251,191,36,0.1)', 
        padding: '15px', 
        borderRadius: '10px', 
        marginBottom: '20px' 
      }}>
        <p><strong>Admin:</strong> {currentUser.username}</p>
        <p><strong>Connected Wallet:</strong> 
          <span style={{ fontSize: '0.9em', fontFamily: 'monospace' }}>
            {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Not connected'}
          </span>
        </p>
        <p><strong>Contract Owner:</strong> 
          <span style={{ fontSize: '0.9em', fontFamily: 'monospace' }}>
            {contractOwner ? `${contractOwner.slice(0, 6)}...${contractOwner.slice(-4)}` : 'Unknown'}
          </span>
        </p>
        <p><strong>Owner Status:</strong> 
          <span style={{ color: isOwner ? '#2ed573' : '#e74c3c' }}>
            {isOwner ? '✅ You are contract owner' : '❌ You are NOT contract owner'}
          </span>
        </p>
        <p><strong>Blockchain:</strong> 
          <span style={{ color: isConnected && CONTRACT_ADDRESS ? '#2ed573' : '#f39c12' }}>
            {isConnected && CONTRACT_ADDRESS ? '✅ Connected' : '⚠️ Not Connected'}
          </span>
        </p>
      </div>

      {message.text && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Warning if not contract owner */}
      {isConnected && CONTRACT_ADDRESS && !isOwner && contractOwner && (
        <div style={{ 
          background: 'rgba(220,53,69,0.1)', 
          padding: '15px', 
          borderRadius: '10px', 
          marginBottom: '20px',
          border: '1px solid #dc3545'
        }}>
          <h4 style={{ color: '#721c24', marginBottom: '10px' }}>⚠️ Authorization Issue</h4>
          <p style={{ color: '#721c24', margin: '5px 0' }}>
            <strong>You cannot authorize manufacturers on blockchain!</strong>
          </p>
          <p style={{ color: '#721c24', margin: '5px 0' }}>
            Only the contract owner can authorize manufacturers. You need to connect with the wallet address: 
            <code style={{ background: 'rgba(0,0,0,0.1)', padding: '2px 4px', borderRadius: '3px' }}>
              {contractOwner}
            </code>
          </p>
          <p style={{ color: '#721c24', margin: '5px 0' }}>
            This is likely Hardhat account #0. Import this private key to MetaMask:
            <code style={{ background: 'rgba(0,0,0,0.1)', padding: '2px 4px', borderRadius: '3px', display: 'block', marginTop: '5px' }}>
              0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
            </code>
          </p>
        </div>
      )}

      {/* Debug Information */}
      {isConnected && CONTRACT_ADDRESS && (
        <div style={{ 
          background: 'rgba(0,123,255,0.1)', 
          padding: '15px', 
          borderRadius: '10px', 
          marginBottom: '20px',
          border: '1px solid #007bff'
        }}>
          <h4 style={{ color: '#004085', marginBottom: '10px' }}>🔍 Debug Information</h4>
          <div style={{ fontSize: '0.9em', color: '#004085' }}>
            <p><strong>Connected:</strong> {isConnected ? 'Yes' : 'No'}</p>
            <p><strong>Contract Address:</strong> <code>{CONTRACT_ADDRESS}</code></p>
            <p><strong>Connected Account:</strong> <code>{account || 'None'}</code></p>
            <p><strong>Contract Owner:</strong> <code>{contractOwner || 'Unknown'}</code></p>
            <p><strong>Is Owner:</strong> {isOwner ? 'Yes' : 'No'}</p>
            <p><strong>Contract Object:</strong> {contract ? 'Initialized' : 'Not initialized'}</p>
          </div>
          {!isOwner && contractOwner && (
            <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(255,193,7,0.2)', borderRadius: '5px' }}>
              <strong>Action Required:</strong> Switch MetaMask to the contract owner address: <code>{contractOwner}</code>
            </div>
          )}
        </div>
      )}

      {/* Address Fix Tool */}
      {isConnected && CONTRACT_ADDRESS && (
        <div style={{ 
          background: 'rgba(220,53,69,0.1)', 
          padding: '15px', 
          borderRadius: '10px', 
          marginBottom: '20px',
          border: '1px solid #dc3545'
        }}>
          <h4 style={{ color: '#721c24', marginBottom: '10px' }}>🔧 Fix Invalid Addresses</h4>
          <p style={{ color: '#721c24', marginBottom: '10px' }}>
            If you see manufacturers with 64-character addresses (private keys), click below to fix them:
          </p>
          <button
            className="btn btn-warning"
            onClick={() => {
              const users = getUsers();
              let fixed = 0;
              
              users.forEach(user => {
                if (user.role === 'manufacturer' && user.walletAddress && user.walletAddress.length > 42) {
                  // This is likely a private key, convert to address
                  if (user.walletAddress === '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d') {
                    user.walletAddress = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
                    fixed++;
                  }
                  // Add more mappings if needed
                }
              });
              
              if (fixed > 0) {
                saveUsers(users);
                loadData();
                setMessage({ 
                  type: 'success', 
                  text: `Fixed ${fixed} invalid wallet address(es)!` 
                });
                setTimeout(() => setMessage({ type: '', text: '' }), 3000);
              } else {
                setMessage({ 
                  type: 'info', 
                  text: 'No invalid addresses found to fix.' 
                });
                setTimeout(() => setMessage({ type: '', text: '' }), 3000);
              }
            }}
            style={{ fontSize: '0.9rem' }}
          >
            🔧 Fix Invalid Addresses
          </button>
        </div>
      )}

      {/* Pending Manufacturer Requests */}
      <div className="admin-section">
        <h3 style={{ color: '#333', marginBottom: '20px' }}>
          📋 Pending Manufacturer Requests ({pendingRequests.length})
        </h3>
        
        {pendingRequests.length === 0 ? (
          <div className="no-data">
            <p>No pending requests</p>
          </div>
        ) : (
          <div className="requests-list">
            {pendingRequests.map((request) => (
              <motion.div
                key={request.id}
                className="request-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="request-info">
                  <h4>{request.username}</h4>
                  <p><strong>Company:</strong> {request.companyName}</p>
                  <p><strong>Email:</strong> {request.email}</p>
                  <p><strong>Wallet:</strong> {request.walletAddress ? `${request.walletAddress.slice(0, 6)}...${request.walletAddress.slice(-4)}` : 'Not provided'}</p>
                  <p><strong>Requested:</strong> {new Date(request.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="request-actions">
                  <button
                    className="btn btn-success"
                    onClick={() => handleApproveManufacturer(request.id)}
                    style={{ marginRight: '10px' }}
                    disabled={loading}
                  >
                    {loading ? 'Processing...' : '✅ Approve'}
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => handleRejectManufacturer(request.id)}
                  >
                    ❌ Reject
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Approved Manufacturers */}
      <div className="admin-section">
        <h3 style={{ color: '#333', marginBottom: '20px' }}>
          ✅ Approved Manufacturers ({approvedManufacturers.length})
        </h3>
        
        {approvedManufacturers.length === 0 ? (
          <div className="no-data">
            <p>No approved manufacturers</p>
          </div>
        ) : (
          <div className="manufacturers-list">
            {approvedManufacturers.map((manufacturer) => (
              <motion.div
                key={manufacturer.id}
                className="manufacturer-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="manufacturer-info">
                  <h4>{manufacturer.username}</h4>
                  <p><strong>Company:</strong> {manufacturer.companyName}</p>
                  <p><strong>Email:</strong> {manufacturer.email}</p>
                  <p><strong>Wallet:</strong> {manufacturer.walletAddress ? `${manufacturer.walletAddress.slice(0, 6)}...${manufacturer.walletAddress.slice(-4)}` : 'Not provided'}</p>
                  <p><strong>Approved:</strong> {new Date(manufacturer.approvedAt || manufacturer.createdAt).toLocaleDateString()}</p>
                  <p><strong>Blockchain Status:</strong> 
                    <span style={{ color: manufacturer.blockchainAuthorized ? '#2ed573' : '#f39c12' }}>
                      {manufacturer.blockchainAuthorized ? '✅ Authorized' : '⚠️ Not Authorized'}
                    </span>
                  </p>
                </div>
                <div className="manufacturer-actions" style={{ display: 'flex', gap: '10px' }}>
                  {isConnected && CONTRACT_ADDRESS && manufacturer.walletAddress && !manufacturer.blockchainAuthorized && (
                    <button
                      className="btn btn-primary"
                      onClick={() => handleBlockchainAuthorize(manufacturer.id)}
                      disabled={loading}
                      style={{ fontSize: '0.9rem' }}
                    >
                      🔗 Authorize on Blockchain
                    </button>
                  )}
                  <button
                    className="btn btn-danger"
                    onClick={() => handleRevokeAccess(manufacturer.id)}
                  >
                    🚫 Revoke Access
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* All Products Overview */}
      <div className="admin-section">
        <h3 style={{ color: '#333', marginBottom: '20px' }}>
          📦 All Registered Products ({allProducts.length})
        </h3>
        
        {allProducts.length === 0 ? (
          <div className="no-data">
            <p>No products registered yet</p>
          </div>
        ) : (
          <div className="products-overview">
            {allProducts.map((product) => (
              <motion.div
                key={product.id}
                className="product-overview-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="product-overview-info">
                  <h4>{product.name}</h4>
                  <p><strong>ID:</strong> {product.id}</p>
                  <p><strong>Manufacturer:</strong> {product.manufacturer}</p>
                  <p><strong>Registered:</strong> {new Date(product.timestamp).toLocaleDateString()}</p>
                </div>
                <div className="product-status">
                  <span className="status-badge genuine">✅ Verified</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* System Statistics */}
      <div className="admin-section">
        <h3 style={{ color: '#333', marginBottom: '20px' }}>
          📊 System Statistics
        </h3>
        
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{pendingRequests.length}</div>
            <div className="stat-label">Pending Requests</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{approvedManufacturers.length}</div>
            <div className="stat-label">Active Manufacturers</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{allProducts.length}</div>
            <div className="stat-label">Total Products</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{getUsers().filter(u => u.role === 'admin').length}</div>
            <div className="stat-label">System Admins</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default AdminPanel;