const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const MedicanDetails = sequelize.define("medican_details", {
  stripsPerBox: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  tabletsPerStrip: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  isSoldByTablet: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isSoldByStrip: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  boxesInStock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  looseStripsInStock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
});

module.exports = MedicanDetails;
