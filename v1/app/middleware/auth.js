const jwt = require("jsonwebtoken");

const JWT_KEY = process.env.JWT_KEY;

function AuthMiddleware(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_KEY, (err, user) => {
    if (err) return res.sendStatus(401);
    if (user && !user.active)
      return res.status(400).json({ message: "current user not active" });
    req.user = user;
    //console.log(user);
    next();
  });
}

function allowedRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(401).json({ message: "access denided" });
    next();
  };
}

module.exports = { AuthMiddleware, allowedRoles };
