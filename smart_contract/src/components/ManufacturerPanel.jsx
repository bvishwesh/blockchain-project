import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import QRCode from 'qrcode';
import { useWeb3 } from '../contexts/Web3Context';
import Web3Connection from './Web3Connection';

function ManufacturerPanel({ currentUser }) {
  const [formData, setFormData] = useState({
    productId: '',
    productName: ''
  });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  const { isConnected, addProduct, getManufacturerProducts, account, CONTRACT_ADDRESS, isAuthorizedManufacturer } = useWeb3();
  const [isAuthorized, setIsAuthorized] = useState(null);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const generateQRCode = async (productId) => {
    try {
      const qrCodeDataURL = await QRCode.toDataURL(productId, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      return qrCodeDataURL;
    } catch (error) {
      console.error('Error generating QR code:', error);
      return null;
    }
  };

  const getProducts = () => {
    const products = localStorage.getItem('products');
    return products ? JSON.parse(products) : [];
  };

  const saveProducts = (products) => {
    localStorage.setItem('products', JSON.stringify(products));
  };

  const registerProduct = async (e) => {
    e.preventDefault();
    
    if (!formData.productId || !formData.productName) {
      setMessage({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      if (isConnected && CONTRACT_ADDRESS) {
        // Use blockchain
        const tx = await addProduct(formData.productId, formData.productName);
        
        // Generate QR code
        const qrCode = await generateQRCode(formData.productId);

        // Create new product for local display
        const newProduct = {
          id: formData.productId,
          name: formData.productName,
          manufacturer: account,
          timestamp: Date.now(),
          qrCode,
          verified: true,
          txHash: tx.hash
        };

        setProducts(prev => [newProduct, ...prev]);
        setMessage({ type: 'success', text: `Product registered on blockchain! TX: ${tx.hash.slice(0, 10)}...` });
      } else {
        // Fallback to localStorage
        const existingProducts = getProducts();
        
        // Check if product ID already exists
        if (existingProducts.find(p => p.id === formData.productId)) {
          setMessage({ type: 'error', text: 'Product ID already exists. Please use a different ID.' });
          setLoading(false);
          return;
        }

        // Generate QR code
        const qrCode = await generateQRCode(formData.productId);

        // Create new product
        const newProduct = {
          id: formData.productId,
          name: formData.productName,
          manufacturer: currentUser.username,
          companyName: currentUser.companyName,
          timestamp: Date.now(),
          qrCode,
          verified: true
        };

        // Save to localStorage
        const updatedProducts = [newProduct, ...existingProducts];
        saveProducts(updatedProducts);

        // Update local state
        setProducts(prev => [newProduct, ...prev]);
        setMessage({ type: 'success', text: 'Product registered locally (connect wallet for blockchain)!' });
      }

      setFormData({ productId: '', productName: '' });

    } catch (error) {
      console.error('Error registering product:', error);
      if (error.message.includes('Product already exists')) {
        setMessage({ type: 'error', text: 'Product ID already exists on blockchain. Please use a different ID.' });
      } else if (error.message.includes('Not an authorized manufacturer')) {
        setMessage({ type: 'error', text: 'You are not authorized on the blockchain. Please contact admin to authorize your wallet address.' });
      } else if (error.message.includes('user rejected')) {
        setMessage({ type: 'error', text: 'Transaction was rejected. Please try again.' });
      } else {
        setMessage({ type: 'error', text: `Failed to register product: ${error.message}` });
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadQRCode = (qrCode, productId) => {
    const link = document.createElement('a');
    link.download = `qr-code-${productId}.png`;
    link.href = qrCode;
    link.click();
  };

  const loadManufacturerProducts = () => {
    const allProducts = getProducts();
    const manufacturerProducts = allProducts.filter(p => p.manufacturer === currentUser.username);
    setProducts(manufacturerProducts);
  };

  // Check blockchain authorization when wallet connects
  useEffect(() => {
    const checkAuthorization = async () => {
      if (isConnected && CONTRACT_ADDRESS && account) {
        try {
          const authorized = await isAuthorizedManufacturer(account);
          setIsAuthorized(authorized);
        } catch (error) {
          console.error('Error checking authorization:', error);
          setIsAuthorized(false);
        }
      } else {
        setIsAuthorized(null);
      }
    };

    checkAuthorization();
  }, [isConnected, CONTRACT_ADDRESS, account, isAuthorizedManufacturer]);

  useEffect(() => {
    loadManufacturerProducts();
  }, [currentUser]);

  if (!currentUser?.approved) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <h2>🏭 Manufacturer Panel</h2>
        <div className="error">
          Your manufacturer account is pending admin approval. Please wait for approval to access this panel.
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
        🏭 Manufacturer Panel
      </h2>

      <Web3Connection />

      <div className="manufacturer-info" style={{ 
        background: isConnected && CONTRACT_ADDRESS ? 'rgba(34,197,94,0.1)' : 'rgba(251,191,36,0.1)', 
        padding: '15px', 
        borderRadius: '10px', 
        marginBottom: '20px' 
      }}>
        <p><strong>Company:</strong> {currentUser.companyName}</p>
        <p><strong>Username:</strong> {currentUser.username}</p>
        <p><strong>Status:</strong> <span style={{ color: '#2ed573' }}>✅ Approved</span></p>
        <p><strong>Registered Wallet:</strong> 
          <span style={{ fontSize: '0.9em', fontFamily: 'monospace' }}>
            {currentUser.walletAddress ? `${currentUser.walletAddress.slice(0, 6)}...${currentUser.walletAddress.slice(-4)}` : 'Not provided'}
          </span>
        </p>
        <p><strong>Connected Wallet:</strong> 
          <span style={{ fontSize: '0.9em', fontFamily: 'monospace' }}>
            {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Not connected'}
          </span>
        </p>
        <p><strong>Wallet Match:</strong> 
          <span style={{ color: currentUser.walletAddress && account && currentUser.walletAddress.toLowerCase() === account.toLowerCase() ? '#2ed573' : '#e74c3c' }}>
            {currentUser.walletAddress && account ? 
              (currentUser.walletAddress.toLowerCase() === account.toLowerCase() ? '✅ Match' : '❌ Mismatch') : 
              '⚠️ Cannot verify'
            }
          </span>
        </p>
        <p><strong>Blockchain:</strong> 
          <span style={{ color: isConnected && CONTRACT_ADDRESS ? '#2ed573' : '#f39c12' }}>
            {isConnected && CONTRACT_ADDRESS ? '✅ Connected' : '⚠️ Not Connected'}
          </span>
        </p>
        {isConnected && CONTRACT_ADDRESS && (
          <p><strong>Blockchain Authorization:</strong> 
            <span style={{ color: isAuthorized === true ? '#2ed573' : isAuthorized === false ? '#e74c3c' : '#f39c12' }}>
              {isAuthorized === true ? '✅ Authorized' : isAuthorized === false ? '❌ Not Authorized' : '⏳ Checking...'}
            </span>
          </p>
        )}
      </div>

      {message.text && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Debugging Section */}
      {isConnected && CONTRACT_ADDRESS && (
        <div style={{ 
          background: 'rgba(255,193,7,0.1)', 
          padding: '15px', 
          borderRadius: '10px', 
          marginBottom: '20px',
          border: '1px solid #ffc107'
        }}>
          <h4 style={{ color: '#856404', marginBottom: '10px' }}>🔍 Debug Information</h4>
          <p><strong>Issue:</strong> If wallet addresses don't match, you need to:</p>
          <ol style={{ marginLeft: '20px', color: '#856404' }}>
            <li>Use the same wallet address that was registered and authorized</li>
            <li>Or ask admin to authorize your current connected wallet</li>
          </ol>
          {currentUser.walletAddress && account && currentUser.walletAddress.toLowerCase() !== account.toLowerCase() && (
            <div style={{ background: 'rgba(220,53,69,0.1)', padding: '10px', borderRadius: '5px', marginTop: '10px' }}>
              <strong style={{ color: '#721c24' }}>⚠️ Wallet Mismatch Detected!</strong>
              <p style={{ color: '#721c24', margin: '5px 0' }}>
                Your connected wallet ({account}) is different from your registered wallet ({currentUser.walletAddress}).
              </p>
              <p style={{ color: '#721c24', margin: '5px 0' }}>
                Please either switch to your registered wallet or ask admin to authorize your current wallet.
              </p>
            </div>
          )}
        </div>
      )}

      <form onSubmit={registerProduct}>
        <div className="form-group">
          <label htmlFor="productId">Product ID</label>
          <input
            type="text"
            id="productId"
            name="productId"
            value={formData.productId}
            onChange={handleInputChange}
            placeholder="Enter unique product ID (e.g., PROD-001)"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="productName">Product Name</label>
          <input
            type="text"
            id="productName"
            name="productName"
            value={formData.productName}
            onChange={handleInputChange}
            placeholder="Enter product name"
            required
          />
        </div>

        <button 
          type="submit" 
          className="btn btn-primary" 
          disabled={loading}
          style={{ width: '100%' }}
        >
          {loading ? 'Registering...' : 'Register Product'}
        </button>
      </form>

      {products.length > 0 && (
        <div className="product-list">
          <h3 style={{ marginBottom: '20px', color: '#333' }}>Your Registered Products ({products.length})</h3>
          {products.map((product) => (
            <motion.div
              key={product.id}
              className="product-item"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
            >
              <div className="product-info">
                <h3>{product.name}</h3>
                <p><strong>ID:</strong> {product.id}</p>
                <p><strong>Registered:</strong> {new Date(product.timestamp).toLocaleDateString()}</p>
                <p><strong>Status:</strong> <span style={{ color: '#2ed573' }}>✅ Verified</span></p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                {product.qrCode && (
                  <>
                    <img 
                      src={product.qrCode} 
                      alt={`QR Code for ${product.id}`}
                      className="qr-code"
                    />
                    <button
                      className="btn btn-success"
                      onClick={() => downloadQRCode(product.qrCode, product.id)}
                      style={{ padding: '8px 16px', fontSize: '0.9rem' }}
                    >
                      Download QR
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default ManufacturerPanel;