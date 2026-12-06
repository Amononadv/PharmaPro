const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Categories = sequelize.define("categories", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  section: {
    type: DataTypes.ENUM("medical", "cosmetic", "paramedical"),
    allowNull: false,
    defaultValue: "medical",
  },
});

module.exports = Categories;
