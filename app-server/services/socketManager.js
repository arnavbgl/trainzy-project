// Global socket manager to handle io instance
class SocketManager {
  constructor() {
    this.io = null;
  }

  setIO(io) {
    this.io = io;
  }

  getIO() {
    if (!this.io) {
      throw new Error('Socket.IO instance not initialized');
    }
    return this.io;
  }

  emit(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  to(room) {
    if (this.io) {
      return this.io.to(room);
    }
    return { emit: () => {} }; // No-op if not initialized
  }
}

const socketManager = new SocketManager();
export default socketManager;