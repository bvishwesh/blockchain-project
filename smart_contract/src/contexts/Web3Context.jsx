import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';

const Web3Context = createContext();

// Contract ABI (you'll need to update this after deployment)
const CONTRACT_ABI = [
  "function authorizeManufacturer(address _manufacturer) external",
  "function addProduct(string memory _productId, string memory _productName) external",
  "function verifyProduct(string memory _productId) external returns (bool)",
  "function getProduct(string memory _productId) external view returns (string memory, string memory, address, uint256, bool)",
  "function getManufacturerProducts(address _manufacturer) external view returns (string[] memory)",
  "function authorizedManufacturers(address) external view returns (bool)",
  "function owner() external view returns (address)",
  "event ProductRegistered(string indexed productId, address indexed manufacturer, uint256 timestamp)",
  "event ProductVerified(string indexed productId, bool isGenuine, uint256 timestamp)",
  "event ManufacturerAuthorized(address indexed manufacturer)"
];

// You'll need to update this with your deployed contract address
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Will be set after deployment

export const Web3Provider = ({ children }) => {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [chainId, setChainId] = useState(null);

  // Initialize Web3 connection
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask!');
        return;
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();

      setProvider(provider);
      setSigner(signer);
      setAccount(accounts[0]);
      setChainId(network.chainId.toString());
      setIsConnected(true);

      // Initialize contract if address is set
      if (CONTRACT_ADDRESS) {
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        setContract(contract);
      }

      console.log('Connected to wallet:', accounts[0]);
    } catch (error) {
      console.error('Error connecting to wallet:', error);
      alert('Failed to connect wallet');
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setProvider(null);
    setSigner(null);
    setContract(null);
    setAccount(null);
    setIsConnected(false);
    setChainId(null);
  };

  // Switch to local network (for development)
  const switchToLocalNetwork = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x7A69' }], // 31337 in hex (Hardhat local network)
      });
    } catch (error) {
      // If network doesn't exist, add it
      if (error.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x7A69',
            chainName: 'Hardhat Local',
            nativeCurrency: {
              name: 'ETH',
              symbol: 'ETH',
              decimals: 18,
            },
            rpcUrls: ['http://127.0.0.1:8545'],
          }],
        });
      }
    }
  };

  // Check if an address is authorized
  const isAuthorizedManufacturer = async (address) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      return await contract.authorizedManufacturers(address);
    } catch (error) {
      console.error('Error checking authorization:', error);
      throw error;
    }
  };

  // Contract interaction functions
  const addProduct = async (productId, productName) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      const tx = await contract.addProduct(productId, productName);
      await tx.wait();
      return tx;
    } catch (error) {
      console.error('Error adding product:', error);
      throw error;
    }
  };

  const verifyProduct = async (productId) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      const tx = await contract.verifyProduct(productId);
      await tx.wait();
      return tx;
    } catch (error) {
      console.error('Error verifying product:', error);
      throw error;
    }
  };

  const getProduct = async (productId) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      const result = await contract.getProduct(productId);
      return {
        productId: result[0],
        productName: result[1],
        manufacturer: result[2],
        timestamp: result[3],
        exists: result[4]
      };
    } catch (error) {
      console.error('Error getting product:', error);
      throw error;
    }
  };

  const authorizeManufacturer = async (manufacturerAddress) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      console.log('Web3Context: Authorizing manufacturer');
      console.log('- Contract:', contract);
      console.log('- Manufacturer address:', manufacturerAddress);
      console.log('- Signer:', signer);
      console.log('- Signer address:', await signer.getAddress());
      
      const tx = await contract.authorizeManufacturer(manufacturerAddress);
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Transaction confirmed:', receipt);
      
      return tx;
    } catch (error) {
      console.error('Error authorizing manufacturer:', error);
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        data: error.data
      });
      throw error;
    }
  };

  const getManufacturerProducts = async (manufacturerAddress) => {
    if (!contract) throw new Error('Contract not initialized');
    
    try {
      return await contract.getManufacturerProducts(manufacturerAddress);
    } catch (error) {
      console.error('Error getting manufacturer products:', error);
      throw error;
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          setAccount(accounts[0]);
        }
      });

      window.ethereum.on('chainChanged', (chainId) => {
        setChainId(chainId);
        window.location.reload(); // Reload to reset state
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  const value = {
    provider,
    signer,
    contract,
    account,
    isConnected,
    chainId,
    connectWallet,
    disconnectWallet,
    switchToLocalNetwork,
    addProduct,
    verifyProduct,
    getProduct,
    authorizeManufacturer,
    getManufacturerProducts,
    isAuthorizedManufacturer,
    CONTRACT_ADDRESS
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};