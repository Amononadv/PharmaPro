const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Section = sequelize.define("section", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  currency: {
    type: DataTypes.ENUM("USD", "SDG"),
    allowNull: false,
    defaultValue: "SDG",
  },
});

module.exports = Section;
