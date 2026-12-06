const jwt = require("jsonwebtoken");

const generateAccessToken = (user, secret) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      fullname: user.fullname,
      role: user.role,
      permissions: user.permissions || ["sell"],
      active: user.active,
    },
    secret,
    { expiresIn: "1d" }
  );
};

const generateRefreshToken = (secret) => {
  return jwt.sign({ rand: Math.random() }, secret, {
    expiresIn: "90d",
  });
};

module.exports = { generateAccessToken, generateRefreshToken };
