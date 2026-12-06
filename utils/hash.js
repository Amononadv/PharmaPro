const crypto = require("crypto");

function hashed(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(String(password), salt, 1000, 64, "sha512")
    .toString("hex");
  return `${hash}-${salt}`;
}

function verify(password, hashedPwd) {
  if (!hashedPwd || !hashedPwd.includes("-")) return false;
  const salt = hashedPwd.split("-")[1];
  const newHash = crypto
    .pbkdf2Sync(String(password), salt, 1000, 64, "sha512")
    .toString("hex");
  return `${newHash}-${salt}` === hashedPwd;
}

module.exports = { hashed, verify };
