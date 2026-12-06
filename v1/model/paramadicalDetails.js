const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Paramedical = sequelize.define("paramedical_details", {
  material: {
    type: DataTypes.STRING(255),
  },
  size: {
    type: DataTypes.STRING(60),
  },
  usageType: {
    type: DataTypes.STRING,
  },
});

module.exports = Paramedical;
