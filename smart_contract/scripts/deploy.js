const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
  console.log("Deploying ProductRegistry contract...");
  
  // 1. Get the deployer signer
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // 2. Get the contract factory and pass the signer explicitly
  const ProductRegistry = await hre.ethers.getContractFactory("ProductRegistry", deployer);
  const productRegistry = await ProductRegistry.deploy();
  
  await productRegistry.waitForDeployment();
  
  const contractAddress = await productRegistry.getAddress();
  console.log("ProductRegistry deployed to:", contractAddress);
  
  // Save contract address and ABI for frontend
  const contractInfo = {
    address: contractAddress,
    abi: ProductRegistry.interface.format('json')
  };
  
  fs.writeFileSync('src/contract-info.json', JSON.stringify(contractInfo, null, 2));
  console.log("Contract info saved to src/contract-info.json");
  
  // Update Web3Context with contract address
  const web3ContextPath = path.join(__dirname, '../src/contexts/Web3Context.jsx');
  let web3ContextContent = fs.readFileSync(web3ContextPath, 'utf8');
  
  // Replace the empty CONTRACT_ADDRESS with the deployed address
  web3ContextContent = web3ContextContent.replace(
    /const CONTRACT_ADDRESS = "";/,
    `const CONTRACT_ADDRESS = "${contractAddress}";`
  );
  
  fs.writeFileSync(web3ContextPath, web3ContextContent);
  console.log("Web3Context updated with contract address:", contractAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });