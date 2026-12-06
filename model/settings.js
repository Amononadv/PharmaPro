const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Settings = sequelize.define("settings", {
  pharmaName: {
    type: DataTypes.STRING,
    defaultValue: "pharmaPro",
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    type: DataTypes.STRING,
    defaultValue: "General",
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 20,
  },
  usdPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 2500,
    comment: "1 USD value in SDG",
  },
  allowNegativeStock: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  receiptWidth: {
    type: DataTypes.INTEGER,
    defaultValue: 80,
  },
  receiptHeight: {
    type: DataTypes.INTEGER,
    defaultValue: 200,
  },
  printPharmacyInfo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

module.exports = Settings;
