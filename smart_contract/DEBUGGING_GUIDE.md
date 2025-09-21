# Debugging Authorization Issues

## The Problem
The "Not an authorized manufacturer" error occurs when the wallet address used to add products is different from the wallet address that was authorized on the blockchain.

## How to Debug

### 1. Check Wallet Addresses
In the Manufacturer Panel, you'll now see:
- **Registered Wallet**: The address provided during registration
- **Connected Wallet**: The address currently connected to MetaMask
- **Wallet Match**: Whether they match or not
- **Blockchain Authorization**: Whether the connected wallet is authorized on the blockchain

### 2. Common Issues

#### Issue A: Wallet Mismatch
- **Problem**: Connected wallet ≠ Registered wallet
- **Solution**: Switch MetaMask to the registered wallet OR ask admin to authorize the current wallet

#### Issue B: Not Authorized on Blockchain
- **Problem**: Wallet is registered locally but not authorized on blockchain
- **Solution**: Admin needs to authorize the wallet on blockchain

### 3. Using Hardhat Default Accounts

Hardhat provides 20 default accounts. Here are the first few:

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d

Account #2: 0x3C44CdDdB6a900fa2b585dd299e07d5c3C44CdDdB6a900fa2b585dd299e07d5c (10000 ETH)
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
```

### 4. Testing Steps

1. **Deploy Contract** (if not already done):
   ```bash
   cd smart_contract
   npx hardhat run scripts/deploy.js --network localhost
   ```

2. **Import Account to MetaMask**:
   - Copy one of the private keys above
   - In MetaMask: Account menu → Import Account → Paste private key

3. **Register Manufacturer**:
   - Use the imported account's address as wallet address
   - Register as manufacturer

4. **Admin Authorization**:
   - Login as admin
   - Connect MetaMask with account #0 (contract owner)
   - Approve the manufacturer (this will authorize on blockchain)

5. **Test Product Registration**:
   - Login as manufacturer
   - Connect MetaMask with the same account used in registration
   - Try adding a product

### 5. Quick Fix Commands

If you need to authorize a specific address on the blockchain, you can use Hardhat console:

```bash
npx hardhat console --network localhost
```

Then in the console:
```javascript
const ProductRegistry = await ethers.getContractFactory("ProductRegistry");
const contract = await ProductRegistry.attach("YOUR_CONTRACT_ADDRESS");
await contract.authorizeManufacturer("MANUFACTURER_WALLET_ADDRESS");
```

### 6. Contract Owner

The contract owner (who can authorize manufacturers) is the account that deployed the contract. By default, this is account #0:
`0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`

Make sure the admin connects with this account to authorize manufacturers.