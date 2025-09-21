# 🔐 Fake Product Detection System

A blockchain-based solution for product authenticity verification using QR codes and Ethereum smart contracts.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MetaMask browser extension
- Sepolia testnet ETH (get from [Sepolia Faucet](https://sepoliafaucet.com/))

### Installation & Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your Sepolia RPC URL and private key
```

3. **Deploy the smart contract:**
```bash
npm run deploy-contract
```

4. **Update contract info:**
After deployment, copy the contract address and ABI from the console output and update `src/components/Web3Provider.jsx`

5. **Start the development server:**
```bash
npm run dev
```

6. **Open your browser:**
Navigate to `http://localhost:3000`

## 📱 How to Use

### For Manufacturers:
1. Connect MetaMask to Sepolia testnet
2. Switch to Manufacturer Panel
3. Register products with unique IDs and names
4. Download QR codes for your products

### For Consumers:
1. Switch to Scanner Panel
2. Scan QR codes or enter product ID manually
3. View verification result (✅ Genuine / ❌ Fake)

## 🔧 Tech Stack
- **Frontend**: React + Vite + Framer Motion
- **Blockchain**: Solidity + Hardhat + Ethers.js
- **QR Codes**: jsQR + qrcode.js

## 📊 Project Structure
```
smart_contract/
├── contracts/           # Smart contracts (.sol files)
├── scripts/            # Deployment scripts
├── src/
│   ├── components/     # React components
│   ├── App.jsx        # Main application
│   └── main.jsx       # Entry point
├── hardhat.config.js  # Hardhat configuration
└── package.json       # Dependencies
```

## 🛠️ Development Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run deploy-contract  # Deploy smart contract
npm run test         # Run tests
```

---
**Built with ❤️ for blockchain security**