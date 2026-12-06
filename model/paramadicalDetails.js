const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const ParamedicalDetails = sequelize.define("paramedical_details", {
  material: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  size: {
    type: DataTypes.STRING(60),
    allowNull: true,
  },
  usageType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

module.exports = ParamedicalDetails;
