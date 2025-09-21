const { ethers } = require("hardhat");

async function main() {
  // Get the contract address from Web3Context or deployment
  const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Update this with your deployed address
  
  // Get the contract
  const ProductRegistry = await ethers.getContractFactory("ProductRegistry");
  const contract = await ProductRegistry.attach(CONTRACT_ADDRESS);
  
  // Get accounts
  const [owner, addr1, addr2] = await ethers.getSigners();
  
  console.log("=== Authorization Check ===");
  console.log("Contract Address:", CONTRACT_ADDRESS);
  console.log("Contract Owner:", await contract.owner());
  console.log("");
  
  // Check authorization for first few accounts
  const accounts = [owner.address, addr1.address, addr2.address];
  
  for (let i = 0; i < accounts.length; i++) {
    const address = accounts[i];
    const isAuthorized = await contract.authorizedManufacturers(address);
    console.log(`Account #${i} (${address}): ${isAuthorized ? '✅ Authorized' : '❌ Not Authorized'}`);
  }
  
  console.log("");
  console.log("=== To authorize an address ===");
  console.log("Run: npx hardhat run scripts/authorize-manufacturer.js --network localhost");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });