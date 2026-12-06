const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Supplier = sequelize.define("supplier", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

module.exports = Supplier;
