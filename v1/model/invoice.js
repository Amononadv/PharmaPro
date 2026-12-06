const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Invoice = sequelize.define("Invoice", {
  salleType: {
    type: DataTypes.ENUM("cash", "bank"),
    defaultValue: "cash",
  },
  bankType: {
    type: DataTypes.ENUM("bankak", "cashi", "ocash", "fawry"),
    allowNull: true,
  },
  discount: {
    type: DataTypes.DECIMAL,
    allowNull: true,
  },
  totalAmount: {
    type: DataTypes.DECIMAL,
  },
  processId: {
    type: DataTypes.STRING(6),
    allowNull: false,
  }, //
});

module.exports = Invoice;
