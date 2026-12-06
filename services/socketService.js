function Io(io) {
  io.on("connection", (socket) => {
    const user = socket.user;
    if (user) {
      if (user.role) {
        socket.join(`ROLE-${String(user.role).toUpperCase()}`);
      }
      if (user.id) {
        socket.join(`USER-${user.id}`);
      }
    }

    socket.on("disconnect", () => {
      // client disconnected
    });
  });
}

module.exports = { Io };
