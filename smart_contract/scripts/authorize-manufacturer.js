const { ethers } = require("hardhat");

async function main() {
  // Get the contract address from Web3Context or deployment
  const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Update this with your deployed address
  
  // Address to authorize (change this to the manufacturer's wallet address)
  const MANUFACTURER_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Account #1 by default
  
  // Get the contract
  const ProductRegistry = await ethers.getContractFactory("ProductRegistry");
  const contract = await ProductRegistry.attach(CONTRACT_ADDRESS);
  
  // Get the owner account (should be account #0)
  const [owner] = await ethers.getSigners();
  
  console.log("=== Authorizing Manufacturer ===");
  console.log("Contract Address:", CONTRACT_ADDRESS);
  console.log("Contract Owner:", owner.address);
  console.log("Manufacturer to authorize:", MANUFACTURER_ADDRESS);
  console.log("");
  
  // Check if already authorized
  const isAlreadyAuthorized = await contract.authorizedManufacturers(MANUFACTURER_ADDRESS);
  console.log("Currently authorized:", isAlreadyAuthorized);
  
  if (isAlreadyAuthorized) {
    console.log("✅ Manufacturer is already authorized!");
    return;
  }
  
  // Authorize the manufacturer
  console.log("Authorizing manufacturer...");
  const tx = await contract.authorizeManufacturer(MANUFACTURER_ADDRESS);
  await tx.wait();
  
  console.log("✅ Manufacturer authorized!");
  console.log("Transaction hash:", tx.hash);
  
  // Verify authorization
  const isNowAuthorized = await contract.authorizedManufacturers(MANUFACTURER_ADDRESS);
  console.log("Verification - Now authorized:", isNowAuthorized);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });