/**
 * Leichtgewichtiger Server-Sent-Events (SSE) Hub für Live-Updates zwischen
 * allen verbundenen Haushaltsgeräten (Handy, Tablet, Laptop).
 */
export function createSseHub({ heartbeatMs = 25000 } = {}) {
  /** @type {Set<import('node:http').ServerResponse>} */
  const clients = new Set();

  const timer = setInterval(() => {
    for (const res of clients) {
      try {
        res.write(': ping\n\n');
      } catch {
        clients.delete(res);
      }
    }
  }, heartbeatMs);
  timer.unref?.();

  function addClient(req, res, initialPayload) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`event: ready\ndata: ${JSON.stringify(initialPayload)}\n\n`);
    clients.add(res);

    req.on('close', () => {
      clients.delete(res);
    });
  }

  function broadcast(eventName, payload) {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of clients) {
      try {
        res.write(frame);
      } catch {
        clients.delete(res);
      }
    }
  }

  function closeAll() {
    clearInterval(timer);
    for (const res of clients) {
      try {
        res.end();
      } catch {
        // Ignorieren beim Herunterfahren
      }
    }
    clients.clear();
  }

  return {
    addClient,
    broadcast,
    closeAll,
    get clientCount() {
      return clients.size;
    },
  };
}
