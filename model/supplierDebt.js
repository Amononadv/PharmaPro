const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const SupplierDebt = sequelize.define("supplier_debt", {
  TotalPurchases: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
  },
  TotalPaid: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
  },
  Balance: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
  },
  LastTransactionDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  BalanceStatus: {
    type: DataTypes.ENUM("debt", "credit", "settled"),
    defaultValue: "settled",
  },
});

module.exports = SupplierDebt;
