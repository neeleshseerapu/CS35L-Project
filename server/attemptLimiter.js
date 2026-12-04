
const MAX_TRACKED_KEYS = 10000;

// blocks a key (like a username) after too many attempts in a time window

export function createAttemptLimiter({ maxAttempts, windowMs }) {
    // key -> times of its recent attempts
    const attempts = new Map();

    function recentAttempts(key) {
        const cutoff = Date.now() - windowMs;
        return (attempts.get(key) ?? []).filter((time) => time > cutoff);
    }

    function dropExpiredKeys() {
        for (const key of attempts.keys()) {
            if (recentAttempts(key).length === 0) attempts.delete(key);
        }
    }

    return {
        isBlocked(key) {
            return recentAttempts(key).length >= maxAttempts;
        },
        record(key) {
            if (attempts.size >= MAX_TRACKED_KEYS) dropExpiredKeys();
            attempts.set(key, [...recentAttempts(key), Date.now()]);
        },
        clear(key) {
            attempts.delete(key);
        },
    };
}
