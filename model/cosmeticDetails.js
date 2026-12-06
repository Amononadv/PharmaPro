const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const CosmeticDetails = sequelize.define("cosmetic_details", {
  skinType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  volume: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  code: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

module.exports = CosmeticDetails;
