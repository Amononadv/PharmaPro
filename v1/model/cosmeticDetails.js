const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const CosmeticDetails = sequelize.define("cosmetic_details", {
  skinType: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  volume: {
    type: DataTypes.STRING,
  },
  code: {
    type: DataTypes.STRING,
  },
});

module.exports = CosmeticDetails;
