const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const InvoiceItems = sequelize.define("invoiceItems", {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  unitType: {
    type: DataTypes.STRING,
    defaultValue: "unit",
  },
  unitPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
});

module.exports = InvoiceItems;
