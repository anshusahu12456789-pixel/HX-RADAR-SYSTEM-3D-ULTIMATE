
export function createNotificationController(onNotify = () => {}) {
  const notifications = [];
  let nextId = 1;

  function notify(message, type = "info", duration = 4000) {
    const notification = {
      id: nextId++,
      message: String(message),
      type,
      createdAt: Date.now(),
      expiresAt: duration > 0
        ? Date.now() + duration
        : null
    };

    notifications.push(notification);
    onNotify({ ...notification });

    return notification.id;
  }

  function remove(id) {
    const index = notifications.findIndex(
      (item) => item.id === id
    );

    if (index !== -1) {
      notifications.splice(index, 1);
      return true;
    }

    return false;
  }

  function getActive() {
    const now = Date.now();

    for (let i = notifications.length - 1; i >= 0; i--) {
      const item = notifications[i];

      if (item.expiresAt !== null && item.expiresAt <= now) {
        notifications.splice(i, 1);
      }
    }

    return notifications.map((item) => ({ ...item }));
  }

  function clear() {
    notifications.length = 0;
  }

  return {
    notify,
    remove,
    getActive,
    clear
  };
}
