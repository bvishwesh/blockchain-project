// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract ProductRegistry {
    struct Product {
        string productId;
        string productName;
        address manufacturer;
        uint256 timestamp;
        bool exists;
    }
    
    mapping(string => Product) public products;
    mapping(address => string[]) public manufacturerProducts;
    mapping(address => bool) public authorizedManufacturers;
    
    address public owner;
    
    event ProductRegistered(string indexed productId, address indexed manufacturer, uint256 timestamp);
    event ProductVerified(string indexed productId, bool isGenuine, uint256 timestamp);
    event ManufacturerAuthorized(address indexed manufacturer);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier onlyAuthorizedManufacturer() {
        require(authorizedManufacturers[msg.sender], "Not an authorized manufacturer");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        authorizedManufacturers[msg.sender] = true; // Owner is automatically authorized
    }
    
    function authorizeManufacturer(address _manufacturer) external onlyOwner {
        authorizedManufacturers[_manufacturer] = true;
        emit ManufacturerAuthorized(_manufacturer);
    }
    
    function addProduct(string memory _productId, string memory _productName) external onlyAuthorizedManufacturer {
        require(bytes(_productId).length > 0, "Product ID cannot be empty");
        require(bytes(_productName).length > 0, "Product name cannot be empty");
        require(!products[_productId].exists, "Product already exists");
        
        products[_productId] = Product({
            productId: _productId,
            productName: _productName,
            manufacturer: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });
        
        manufacturerProducts[msg.sender].push(_productId);
        
        emit ProductRegistered(_productId, msg.sender, block.timestamp);
    }
    
    function verifyProduct(string memory _productId) external returns (bool) {
        bool isGenuine = products[_productId].exists;
        emit ProductVerified(_productId, isGenuine, block.timestamp);
        return isGenuine;
    }
    
    function getProduct(string memory _productId) external view returns (
        string memory productId,
        string memory productName,
        address manufacturer,
        uint256 timestamp,
        bool exists
    ) {
        Product memory product = products[_productId];
        return (
            product.productId,
            product.productName,
            product.manufacturer,
            product.timestamp,
            product.exists
        );
    }
    
    function getManufacturerProducts(address _manufacturer) external view returns (string[] memory) {
        return manufacturerProducts[_manufacturer];
    }
}