import React from 'react';
import { useWeb3 } from '../contexts/Web3Context';

const Web3Connection = () => {
  const { 
    account, 
    isConnected, 
    chainId, 
    connectWallet, 
    disconnectWallet, 
    switchToLocalNetwork,
    CONTRACT_ADDRESS 
  } = useWeb3();

  const getNetworkName = (chainId) => {
    switch (chainId) {
      case '1': return 'Ethereum Mainnet';
      case '11155111': return 'Sepolia Testnet';
      case '31337': return 'Hardhat Local';
      default: return 'Unknown Network';
    }
  };

  return (
    <div className="web3-connection">
      {!isConnected ? (
        <div className="connection-status">
          <p>🔗 Connect your wallet to interact with the blockchain</p>
          <button className="btn-primary" onClick={connectWallet}>
            Connect MetaMask
          </button>
        </div>
      ) : (
        <div className="connection-status connected">
          <div className="connection-info">
            <p>✅ Connected to {getNetworkName(chainId)}</p>
            <p>📍 Account: {account?.slice(0, 6)}...{account?.slice(-4)}</p>
            {CONTRACT_ADDRESS && (
              <p>📄 Contract: {CONTRACT_ADDRESS.slice(0, 6)}...{CONTRACT_ADDRESS.slice(-4)}</p>
            )}
            {!CONTRACT_ADDRESS && (
              <p className="warning">⚠️ Contract not deployed yet</p>
            )}
          </div>
          <div className="connection-actions">
            {chainId !== '31337' && (
              <button className="btn-secondary" onClick={switchToLocalNetwork}>
                Switch to Local Network
              </button>
            )}
            <button className="btn-secondary" onClick={disconnectWallet}>
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Web3Connection;