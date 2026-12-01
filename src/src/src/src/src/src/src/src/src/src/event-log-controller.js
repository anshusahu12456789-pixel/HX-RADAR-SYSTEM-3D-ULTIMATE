
export function createEventLogController(maxEntries = 500) {
  const entries = [];
  let nextId = 1;

  function add(type, message, details = null) {
    const entry = {
      id: nextId++,
      type: String(type).toUpperCase(),
      message: String(message),
      details,
      timestamp: new Date().toISOString()
    };

    entries.push(entry);

    if (entries.length > maxEntries) {
      entries.shift();
    }

    return { ...entry };
  }

  function getAll() {
    return entries.map((entry) => ({ ...entry }));
  }

  function getByType(type) {
    const selectedType = String(type).toUpperCase();

    return entries
      .filter((entry) => entry.type === selectedType)
      .map((entry) => ({ ...entry }));
  }

  function search(query) {
    const term = String(query).toLowerCase();

    return entries
      .filter((entry) =>
        entry.message.toLowerCase().includes(term)
      )
      .map((entry) => ({ ...entry }));
  }

  function clear() {
    entries.length = 0;
  }

  return {
    add,
    getAll,
    getByType,
    search,
    clear
  };
}
