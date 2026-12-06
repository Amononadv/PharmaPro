const jwt = require("jsonwebtoken");

function extractToken(req) {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const parts = req.headers.authorization.split(" ");
    if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
      token = parts[1];
    }
  }
  return token;
}

function AuthMiddleware(req, res, next) {
  const JWT_KEY = process.env.JWT_KEY;
  const token = extractToken(req);

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }

  jwt.verify(token, JWT_KEY, (err, user) => {
    if (err) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired token" });
    }
    if (user && user.active === false) {
      return res
        .status(403)
        .json({ success: false, message: "Current user is not active" });
    }
    req.user = user;
    next();
  });
}

function allowedRoles(...roles) {
  const normalized = roles.map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    const userRole = String(req.user?.role || "").toLowerCase();
    if (!normalized.includes(userRole)) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }
    next();
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    const userRole = String(req.user?.role || "").toLowerCase();
    if (userRole === "admin") return next();
    const perms = Array.isArray(req.user?.permissions)
      ? req.user.permissions
      : [];
    if (perms.includes("*") || perms.includes(permission)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Missing required permission: ${permission}`,
    });
  };
}

module.exports = {
  extractToken,
  AuthMiddleware,
  allowedRoles,
  requirePermission,
};
