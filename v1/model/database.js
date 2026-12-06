const { Sequelize } = require("sequelize");
const config = require("../database/config/config");

const env = process.NODE_ENV || "development";
console.log("this is env", env);
const sequelize = new Sequelize(config[env]);

module.exports = sequelize;
