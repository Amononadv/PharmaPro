const crypto = require("crypto");

function hashed(password) {
  const slat = crypto.randomBytes(16).toString("hex");

  const hash = crypto
    .pbkdf2Sync(password, slat, 1000, 64, "sha512")
    .toString("hex");
  return `${hash}-${slat}`;
}

function verify(password, hasedPwd) {
  const slat = hasedPwd.split("-")[1];

  const newHash = crypto
    .pbkdf2Sync(password, slat, 1000, 64, "sha512")
    .toString("hex");
  return `${newHash}-${slat}` === hasedPwd;
}

module.exports = { hashed, verify };
