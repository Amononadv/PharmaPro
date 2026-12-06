const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const SupplierTransaction = sequelize.define("supplier_transaction", {
  type: {
    type: DataTypes.ENUM("Purchase", "Payment"),
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  note: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  transactionDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = SupplierTransaction;
