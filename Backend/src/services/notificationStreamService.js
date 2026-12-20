const clientsByUser = new Map();
const HEARTBEAT_INTERVAL_MS = 25 * 1000;

const writeSseEvent = (res, eventName, payload) => {
    if (res.writableEnded || res.destroyed) {
        return;
    }

    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
};

export const registerNotificationClient = (userId, req, res) => {
    const key = userId.toString();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    if (typeof res.flushHeaders === "function") {
        res.flushHeaders();
    }

    res.write("retry: 10000\n\n");
    writeSseEvent(res, "notifications:connected", { connected: true });

    let userClients = clientsByUser.get(key);
    if (!userClients) {
        userClients = new Set();
        clientsByUser.set(key, userClients);
    }
    userClients.add(res);

    const heartbeat = setInterval(() => {
        if (res.writableEnded || res.destroyed) {
            return;
        }
        res.write(": ping\n\n");
    }, HEARTBEAT_INTERVAL_MS);

    if (typeof heartbeat.unref === "function") {
        heartbeat.unref();
    }

    const cleanup = () => {
        clearInterval(heartbeat);
        const set = clientsByUser.get(key);
        if (set) {
            set.delete(res);
            if (set.size === 0) {
                clientsByUser.delete(key);
            }
        }
    };

    req.on("close", cleanup);
    res.on("close", cleanup);

    return cleanup;
};

export const emitNotificationEvent = (userId, eventName, payload) => {
    if (!userId) return;
    const key = userId.toString();
    const userClients = clientsByUser.get(key);
    if (!userClients || userClients.size === 0) {
        return;
    }

    userClients.forEach((res) => {
        try {
            writeSseEvent(res, eventName, payload);
        } catch {
            userClients.delete(res);
        }
    });
};

export const getConnectedClientCount = (userId) => {
    const userClients = clientsByUser.get(userId?.toString());
    return userClients ? userClients.size : 0;
};
