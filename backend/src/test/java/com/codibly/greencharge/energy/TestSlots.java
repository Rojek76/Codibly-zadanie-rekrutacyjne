package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.GenerationInterval;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Helpers for building half-hour slots in tests.
 */
final class TestSlots {

    private TestSlots() {
    }

    /**
     * Slot with the given clean share: {@code wind = clean}, {@code gas = 100 - clean}.
     */
    static GenerationInterval slot(Instant from, double clean) {
        return new GenerationInterval(from, from.plus(Duration.ofMinutes(30)),
                Map.of("wind", clean, "gas", 100 - clean));
    }

    /**
     * Consecutive slots starting at {@code from}, one per given clean share.
     */
    static List<GenerationInterval> slots(Instant from, double... cleanShares) {
        List<GenerationInterval> result = new ArrayList<>();
        for (int i = 0; i < cleanShares.length; i++) {
            result.add(slot(from.plus(Duration.ofMinutes(30L * i)), cleanShares[i]));
        }
        return result;
    }

    /**
     * {@code count} consecutive slots, all with the same clean share.
     */
    static List<GenerationInterval> flat(Instant from, int count, double clean) {
        double[] shares = new double[count];
        java.util.Arrays.fill(shares, clean);
        return slots(from, shares);
    }
}
