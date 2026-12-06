const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Purchases = sequelize.define("purchase", {
  invoiceNumber: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  totalAmount: {
    type: DataTypes.DECIMAL,
    allowNull: false,
  },
  paidAmount: {
    type: DataTypes.DECIMAL,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.ENUM("pending", "complated", "cancelled"),
    defaultValue: "complated",
  },
});

module.exports = Purchases;
