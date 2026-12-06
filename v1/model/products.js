const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Products = sequelize.define("products", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  manufactory: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  expriy: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  companyPrice: {
    type: DataTypes.DECIMAL,
    allowNull: false,
  },
  unit: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
  },
  parcode: {
    type: DataTypes.STRING,
  },
});

module.exports = Products;
