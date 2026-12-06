const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const PurchaseItems = sequelize.define("purchase_items", {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  unitType: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "Box",
  },
  unitCost: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  unitCostUsd: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  subTotal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
});

module.exports = PurchaseItems;
