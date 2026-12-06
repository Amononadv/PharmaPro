const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Purchases = sequelize.define("purchase", {
  invoiceNumber: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  paidAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  currency: {
    type: DataTypes.ENUM("USD", "SDG"),
    defaultValue: "SDG",
  },
  exchangeRate: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM("pending", "completed", "cancelled"),
    defaultValue: "completed",
  },
});

module.exports = Purchases;
