const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const SupplierDebt = sequelize.define("supplier_debt", {
  TotalPurchases: {
    type: DataTypes.DECIMAL,
    allowNull: false,
  },
  TotalPaid: {
    type: DataTypes.DECIMAL,
    allowNull: false,
  },
  Balance: {
    type: DataTypes.DECIMAL,
  },
  LastTransactionDate: {
    type: DataTypes.DATE,
    defaultValue: Date.now(),
  },
  BalanceStatus: {
    type: DataTypes.ENUM("debt", "credit", "settled"),
  },
});

module.exports = SupplierDebt;
