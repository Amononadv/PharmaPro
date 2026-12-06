const { Sequelize } = require("sequelize");
const config = require("../database/config/config");

const env = process.env.NODE_ENV || "development";
const sequelize = new Sequelize(config[env]);

module.exports = sequelize;
