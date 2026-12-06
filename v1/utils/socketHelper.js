function sendEvent(req, event, data) {
  req.app.get("io").emit(event, data);
}

module.exports = sendEvent;
