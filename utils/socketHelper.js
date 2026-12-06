function sendEvent(req, event, data, room = null) {
  const io = req.app.get("io");
  if (!io) return;
  if (room) {
    io.to(room).emit(event, data);
  } else {
    io.emit(event, data);
  }
}

module.exports = sendEvent;
