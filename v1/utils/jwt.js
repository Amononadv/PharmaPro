const jwt = require("jsonwebtoken");

const generateAccessToken = (user, JWT_ACCESS_KEY) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    },
    JWT_ACCESS_KEY,
    {
      expiresIn: "15m",
    }
  );
};

const generateRefreshToken = (JWT_ACCESS_KEY) => {
  return jwt.sign({ rand: Math.random() }, JWT_ACCESS_KEY, {
    expiresIn: "90d",
  });
};

module.exports = { generateAccessToken, generateRefreshToken };
