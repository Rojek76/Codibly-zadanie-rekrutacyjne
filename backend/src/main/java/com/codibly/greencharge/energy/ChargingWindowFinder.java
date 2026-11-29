package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.GenerationInterval;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Pure algorithm: finds the window of N consecutive half-hour slots with the highest average clean energy share.
 * Kept free of Spring and I/O so it's easy to test.
 */
public final class ChargingWindowFinder {

    static final int SLOTS_PER_HOUR = 2;
    private static final double EPSILON = 1e-9;

    private ChargingWindowFinder() {
    }

    public record Window(Instant start, Instant end, double cleanEnergyShare) {
    }

    /**
     * @param slots slots sorted by start time; gaps between them are allowed (a window never spans a gap)
     * @param hours charging time in full hours
     * @return the cleanest window, the earliest one if several are equally clean; empty if no run of
     * consecutive slots is long enough
     */
    public static Optional<Window> findCleanest(List<GenerationInterval> slots, int hours) {
        int size = hours * SLOTS_PER_HOUR;
        double[] clean = slots.stream().mapToDouble(s -> CleanEnergy.share(s.mix())).toArray();

        Window best = null;
        double windowSum = 0;
        int runStart = 0; // index where the current run of consecutive slots begins

        for (int i = 0; i < slots.size(); i++) {
            boolean gap = i > 0 && !slots.get(i).from().equals(slots.get(i - 1).to());
            if (gap) {
                runStart = i;
                windowSum = 0;
            }

            windowSum += clean[i];
            int runLength = i - runStart + 1;
            if (runLength > size) {
                windowSum -= clean[i - size]; // slide: drop the slot that left the window
            }

            if (runLength >= size) {
                double average = windowSum / size;
                if (best == null || average > best.cleanEnergyShare() + EPSILON) {
                    best = new Window(slots.get(i - size + 1).from(), slots.get(i).to(), average);
                }
            }
        }
        return Optional.ofNullable(best);
    }
}
