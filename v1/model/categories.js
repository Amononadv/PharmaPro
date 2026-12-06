const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Categories = sequelize.define("categories", {
  name: {
    type: DataTypes.STRING,
  },
  section: {
    type: DataTypes.ENUM("medical", "cosmetic", "paramedical"),
  },
});
