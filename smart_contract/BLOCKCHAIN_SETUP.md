# Blockchain Setup Guide

## Prerequisites

1. **Install MetaMask Extension**
   - Go to https://metamask.io/
   - Install the browser extension
   - Create a wallet or import existing one

## Quick Start (Local Development)

### Step 1: Start Local Blockchain
```bash
npx hardhat node
```
This will start a local Hardhat network on `http://127.0.0.1:8545`

### Step 2: Deploy Contract Locally
```bash
npx hardhat run scripts/deploy.js --network localhost
```
This will:
- Deploy the ProductRegistry contract
- Save contract address and ABI to `src/contract-info.json`

### Step 3: Update Web3Context
After deployment, update the `CONTRACT_ADDRESS` in `src/contexts/Web3Context.jsx`:
```javascript
// Replace this line:
const CONTRACT_ADDRESS = "";

// With your deployed contract address:
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Your actual address
```

### Step 4: Configure MetaMask for Local Network
1. Open MetaMask
2. Click network dropdown (usually shows "Ethereum Mainnet")
3. Click "Add Network" → "Add a network manually"
4. Enter:
   - Network Name: `Hardhat Local`
   - New RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`
5. Save and switch to this network

### Step 5: Import Test Account
1. Copy a private key from the Hardhat node output (Account #0 or #1)
2. In MetaMask: Account menu → Import Account
3. Paste the private key
4. You'll have test ETH to interact with contracts

### Step 6: Start Your App
```bash
npm run dev
```

## Production Deployment (Sepolia Testnet)

### Step 1: Get Test ETH
1. Go to https://sepoliafaucet.com/
2. Enter your MetaMask address
3. Get free test ETH

### Step 2: Configure Environment
Create `.env` file:
```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_key_here
```

### Step 3: Deploy to Sepolia
```bash
npm run deploy-contract
```

### Step 4: Update Contract Address
Update `CONTRACT_ADDRESS` in `src/contexts/Web3Context.jsx` with the Sepolia address.

## Troubleshooting

### MetaMask Not Connecting
- Make sure MetaMask is installed and unlocked
- Check if you're on the correct network
- Try refreshing the page

### Contract Not Found
- Ensure the contract is deployed
- Check the contract address in Web3Context
- Verify you're on the correct network

### Transaction Failures
- Make sure you have enough ETH for gas
- Check if you're authorized (for manufacturer functions)
- Verify the product ID doesn't already exist

## Features Available

### For Everyone (Scanner)
- ✅ Verify product authenticity
- ✅ View product details
- ✅ Works with or without wallet connection

### For Manufacturers (Requires Wallet)
- ✅ Register new products on blockchain
- ✅ Generate QR codes
- ✅ View registered products
- ✅ Real-time transaction confirmations

### For Admins (Contract Owner)
- ✅ Authorize new manufacturers
- ✅ View all system activity
- ✅ Manage contract permissions

## Current Status

- ✅ Smart contract ready
- ✅ Frontend components ready
- ✅ Web3 integration complete
- ⚠️ Contract needs to be deployed
- ⚠️ Contract address needs to be updated in code

Follow the steps above to get your blockchain integration working!