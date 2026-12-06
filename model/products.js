const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Products = sequelize.define("products", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  manufactory: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  expiry: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  batchNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  companyPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: "Purchase/cost price stored in SDG (converted automatically if section is USD)",
  },
  companyPriceUsd: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "Original USD purchase price when section currency is USD",
  },
  profitPercent: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 20,
  },
  sellingPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: "Calculated selling price in SDG",
  },
  unit: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "Box",
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  lowStockThreshold: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 5,
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  barcode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

module.exports = Products;
