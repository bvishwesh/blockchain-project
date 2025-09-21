import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import jsQR from 'jsqr';
import { useWeb3 } from '../contexts/Web3Context';
import Web3Connection from './Web3Connection';

function ScannerPanel() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [manualProductId, setManualProductId] = useState('');
  
  const { isConnected, getProduct, CONTRACT_ADDRESS } = useWeb3();

  const startScanning = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsScanning(true);
        scanQRCode();
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Unable to access camera. Please ensure camera permissions are granted.');
    }
  };

  const stopScanning = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

  const scanQRCode = () => {
    if (!isScanning || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code) {
        console.log('QR Code detected:', code.data);
        verifyProduct(code.data);
        stopScanning();
        return;
      }
    }

    requestAnimationFrame(scanQRCode);
  };

  const verifyProduct = async (productId) => {
    setLoading(true);
    setVerificationResult(null);

    try {
      if (!isConnected || !CONTRACT_ADDRESS) {
        // Fallback to localStorage if not connected to blockchain
        const products = localStorage.getItem('products');
        const localProducts = products ? JSON.parse(products) : [];
        const product = localProducts.find(p => p.id === productId);
        
        if (product && product.verified) {
          setVerificationResult({
            isGenuine: true,
            product: {
              id: product.id,
              name: product.name,
              manufacturer: product.manufacturer,
              companyName: product.companyName,
              timestamp: product.timestamp
            },
            source: 'localStorage'
          });
        } else {
          setVerificationResult({
            isGenuine: false,
            productId,
            source: 'localStorage'
          });
        }
        return;
      }

      // Use blockchain verification
      const product = await getProduct(productId);
      
      if (product.exists) {
        setVerificationResult({
          isGenuine: true,
          product: {
            id: product.productId,
            name: product.productName,
            manufacturer: product.manufacturer,
            timestamp: new Date(Number(product.timestamp) * 1000).toISOString()
          },
          source: 'blockchain'
        });
      } else {
        setVerificationResult({
          isGenuine: false,
          productId,
          source: 'blockchain'
        });
      }
    } catch (error) {
      console.error('Error verifying product:', error);
      setVerificationResult({
        isGenuine: false,
        error: 'Failed to verify product. Please try again.',
        source: isConnected ? 'blockchain' : 'localStorage'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualVerification = (e) => {
    e.preventDefault();
    if (manualProductId.trim()) {
      verifyProduct(manualProductId.trim());
      setManualProductId('');
    }
  };

  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
        📱 Product Scanner
      </h2>

      <Web3Connection />

      <div className="info-banner" style={{ 
        background: isConnected && CONTRACT_ADDRESS ? 'rgba(34,197,94,0.1)' : 'rgba(251,191,36,0.1)', 
        padding: '15px', 
        borderRadius: '10px', 
        marginBottom: '20px',
        textAlign: 'center'
      }}>
        <p>🔍 Scan any product QR code to verify its authenticity</p>
        <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '5px' }}>
          {isConnected && CONTRACT_ADDRESS 
            ? '✅ Connected to blockchain - Real-time verification' 
            : '⚠️ Using local storage - Connect wallet for blockchain verification'
          }
        </p>
      </div>

      <div className="scanner-container">
        {!isScanning ? (
          <div style={{ textAlign: 'center' }}>
            <motion.button
              className="btn btn-primary"
              onClick={startScanning}
              style={{ fontSize: '1.2rem', padding: '20px 40px', marginBottom: '30px' }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              📷 Start Camera Scanner
            </motion.button>
            
            <div style={{ margin: '30px 0', color: '#666' }}>
              <p>— OR —</p>
            </div>

            <form onSubmit={handleManualVerification} style={{ maxWidth: '400px', margin: '0 auto' }}>
              <div className="form-group">
                <label htmlFor="manualProductId">Enter Product ID Manually</label>
                <input
                  type="text"
                  id="manualProductId"
                  value={manualProductId}
                  onChange={(e) => setManualProductId(e.target.value)}
                  placeholder="Enter product ID (e.g., PROD-001)"
                />
              </div>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? 'Verifying...' : 'Verify Product'}
              </button>
            </form>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <video
              ref={videoRef}
              className="scanner-video"
              autoPlay
              playsInline
              muted
            />
            <div className="scanner-overlay"></div>
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            
            <motion.button
              className="btn btn-danger"
              onClick={stopScanning}
              style={{ marginTop: '20px', width: '100%' }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Stop Scanner
            </motion.button>
            
            <p style={{ textAlign: 'center', marginTop: '15px', color: '#666' }}>
              Point your camera at a QR code to scan
            </p>
          </div>
        )}
      </div>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p style={{ marginTop: '15px', color: '#666' }}>Verifying product authenticity...</p>
        </div>
      )}

      <AnimatePresence>
        {verificationResult && (
          <motion.div
            className={`result-card ${verificationResult.isGenuine ? 'result-genuine' : 'result-fake'}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5 }}
          >
            <div className="result-icon">
              {verificationResult.isGenuine ? '✅' : '❌'}
            </div>
            
            <div className="result-title">
              {verificationResult.isGenuine ? 'Genuine Product' : 'Fake Product'}
            </div>
            
            <div className="result-description">
              {verificationResult.isGenuine ? (
                <div>
                  <p><strong>Product:</strong> {verificationResult.product.name}</p>
                  <p><strong>ID:</strong> {verificationResult.product.id}</p>
                  <p><strong>Manufacturer:</strong> {verificationResult.product.manufacturer}</p>
                  {verificationResult.product.companyName && (
                    <p><strong>Company:</strong> {verificationResult.product.companyName}</p>
                  )}
                  <p><strong>Registered:</strong> {new Date(verificationResult.product.timestamp).toLocaleDateString()}</p>
                  <p style={{ marginTop: '10px', color: '#fff' }}>
                    ✅ This product is verified and authentic
                  </p>
                  <p style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '5px' }}>
                    Source: {verificationResult.source === 'blockchain' ? '🔗 Blockchain' : '💾 Local Storage'}
                  </p>
                </div>
              ) : (
                <div>
                  <p>This product is not registered in our system.</p>
                  <p><strong>⚠️ Potentially Counterfeit</strong></p>
                  <p style={{ marginTop: '10px' }}>
                    Please verify with the manufacturer or avoid purchase.
                  </p>
                  {verificationResult.error && <p>{verificationResult.error}</p>}
                  <p style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '5px' }}>
                    Source: {verificationResult.source === 'blockchain' ? '🔗 Blockchain' : '💾 Local Storage'}
                  </p>
                </div>
              )}
            </div>

            <motion.button
              className="btn btn-primary"
              onClick={() => setVerificationResult(null)}
              style={{ marginTop: '20px', backgroundColor: 'rgba(255,255,255,0.2)' }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Scan Another Product
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default ScannerPanel;