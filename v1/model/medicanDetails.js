const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const MedicanDetails = sequelize.define("medican_details", {
  stripsPerBox: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  TabletPerStrip: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  isSoldByTablet: {
    type: DataTypes.BOOLEAN,
  },
  isSoldByStrip: {
    type: DataTypes.BOOLEAN,
  },
  BoxesInStock: {
    type: DataTypes.INTEGER,
  },
  looseStripsInStock: {
    type: DataTypes.INTEGER,
  },
});

module.exports = MedicanDetails;
