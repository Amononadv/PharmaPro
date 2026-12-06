const sequelize = require("./database");
const { DataTypes, ENUM } = require("sequelize");

const Section = sequelize.define("section", {
  name: {
    type: DataTypes.STRING,
  },
  currency: {
    type: DataTypes.ENUM("USD", "SDG"),
    defaultValue: false,
  },
});

module.exports = Section;
