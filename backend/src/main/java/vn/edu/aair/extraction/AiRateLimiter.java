package vn.edu.aair.extraction;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;

/**
 * A bounded per-user AI quota for the single-node deployment.
 * Production clusters should back this policy with Redis or another shared store.
 */
@Component
public class AiRateLimiter {
    private static final int MAX_REQUESTS = 5;
    private static final int GLOBAL_MAX_REQUESTS = 100;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final Map<Long, ArrayDeque<Instant>> requests = new HashMap<>();
    private final ArrayDeque<Instant> globalRequests = new ArrayDeque<>();

    public synchronized boolean tryAcquire(long userId) {
        Instant now = Instant.now();
        Instant cutoff = now.minus(WINDOW);
        expire(globalRequests, cutoff);
        if (globalRequests.size() >= GLOBAL_MAX_REQUESTS) return false;
        requests.values().forEach(timestamps -> expire(timestamps, cutoff));
        requests.values().removeIf(ArrayDeque::isEmpty);
        var timestamps = requests.get(userId);
        if (timestamps == null) {
            timestamps = new ArrayDeque<>();
            requests.put(userId, timestamps);
        }
        if (timestamps.size() >= MAX_REQUESTS) return false;
        timestamps.addLast(now);
        globalRequests.addLast(now);
        return true;
    }

    private static void expire(ArrayDeque<Instant> timestamps, Instant cutoff) {
        while (!timestamps.isEmpty() && !timestamps.peekFirst().isAfter(cutoff)) {
            timestamps.removeFirst();
        }
    }
}
