const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const InvoiceItems = sequelize.define("invoiceItems", {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL,
  },
  unitPrice: {
    type: DataTypes.DECIMAL,
  },
});

module.exports = InvoiceItems;
