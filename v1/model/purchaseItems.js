const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const PurchaseItems = sequelize.define("purchase_itmes", {
  quantity: {
    type: DataTypes.INTEGER,
  },
  unitType: {
    type: DataTypes.STRING,
  },
  unitCost: {
    type: DataTypes.STRING,
  },
  subTotal: {
    type: DataTypes.INTEGER,
  },
});

module.exports = PurchaseItems;
