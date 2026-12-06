const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Invoice = sequelize.define("Invoice", {
  saleType: {
    type: DataTypes.ENUM("cash", "bank"),
    defaultValue: "cash",
  },
  bankType: {
    type: DataTypes.ENUM("bankak", "cashi", "ocash", "fawry"),
    allowNull: true,
  },
  discount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  processId: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
});

module.exports = Invoice;
