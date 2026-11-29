package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.ChargingWindowFinder.Window;
import com.codibly.greencharge.energy.client.GenerationInterval;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.codibly.greencharge.energy.TestSlots.flat;
import static com.codibly.greencharge.energy.TestSlots.slots;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class ChargingWindowFinderTest {

    private static final Instant T0 = Instant.parse("2026-11-30T00:00:00Z");

    private static Instant at(int halfHours) {
        return T0.plus(Duration.ofMinutes(30L * halfHours));
    }

    @Test
    void oneHourWindowUsesTwoSlots() {
        List<GenerationInterval> data = slots(T0, 10, 20, 90, 80, 30);

        Window window = ChargingWindowFinder.findCleanest(data, 1).orElseThrow();

        assertThat(window.start()).isEqualTo(at(2));
        assertThat(window.end()).isEqualTo(at(4));
        assertThat(window.cleanEnergyShare()).isCloseTo(85.0, within(1e-9));
    }

    @Test
    void picksHighestAverageNotHighestSingleSlot() {
        // a single 100% spike next to a 0% slot loses with two steady 70% slots
        List<GenerationInterval> data = slots(T0, 0, 100, 0, 70, 70);

        Window window = ChargingWindowFinder.findCleanest(data, 1).orElseThrow();

        assertThat(window.start()).isEqualTo(at(3));
        assertThat(window.cleanEnergyShare()).isCloseTo(70.0, within(1e-9));
    }

    @Test
    void windowCanCrossMidnight() {
        Instant evening = Instant.parse("2026-11-30T22:00:00Z");
        // 22:00-02:00, the cleanest 2h are 23:00-01:00
        List<GenerationInterval> data = slots(evening, 10, 10, 90, 90, 90, 90, 10, 10);

        Window window = ChargingWindowFinder.findCleanest(data, 2).orElseThrow();

        assertThat(window.start()).isEqualTo(Instant.parse("2026-11-30T23:00:00Z"));
        assertThat(window.end()).isEqualTo(Instant.parse("2026-12-01T01:00:00Z"));
    }

    @Test
    void onTieReturnsEarliestWindow() {
        List<GenerationInterval> data = flat(T0, 12, 55);

        Window window = ChargingWindowFinder.findCleanest(data, 3).orElseThrow();

        assertThat(window.start()).isEqualTo(T0);
        assertThat(window.end()).isEqualTo(at(6));
    }

    @Test
    void neverSpansAGapInTheData() {
        // 01:00-01:30 is missing: the very clean slots around the gap must not be joined
        List<GenerationInterval> data = new ArrayList<>(slots(T0, 20, 20, 100));
        data.addAll(slots(at(3).plus(Duration.ofMinutes(30)), 100, 30, 30));

        Window window = ChargingWindowFinder.findCleanest(data, 1).orElseThrow();

        assertThat(window.start()).isNotEqualTo(at(2));
        assertThat(window.cleanEnergyShare()).isCloseTo(65.0, within(1e-9)); // 100 + 30 after the gap
    }

    @Test
    void emptyWhenNoRunIsLongEnough() {
        List<GenerationInterval> data = new ArrayList<>(flat(T0, 3, 50));
        data.addAll(flat(at(4), 3, 50)); // two runs of 1.5h with a gap

        assertThat(ChargingWindowFinder.findCleanest(data, 2)).isEmpty();
        assertThat(ChargingWindowFinder.findCleanest(List.of(), 1)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(ints = {1, 2, 3, 4, 5, 6})
    void windowAlwaysLastsExactlyTheRequestedHours(int hours) {
        double[] shares = new double[96];
        for (int i = 0; i < shares.length; i++) {
            shares[i] = (i * 37) % 100; // some uneven data
        }

        Optional<Window> window = ChargingWindowFinder.findCleanest(slots(T0, shares), hours);

        assertThat(window).hasValueSatisfying(w ->
                assertThat(Duration.between(w.start(), w.end())).isEqualTo(Duration.ofHours(hours)));
    }

    @Test
    void matchesBruteForceOnLongerData() {
        double[] shares = new double[96];
        for (int i = 0; i < shares.length; i++) {
            shares[i] = 50 + 40 * Math.sin(i / 7.0) + (i % 5);
        }
        List<GenerationInterval> data = slots(T0, shares);

        for (int hours = 1; hours <= 6; hours++) {
            int size = hours * 2;
            int bestStart = 0;
            double bestAvg = -1;
            for (int start = 0; start + size <= shares.length; start++) {
                double sum = 0;
                for (int k = start; k < start + size; k++) {
                    sum += shares[k];
                }
                if (sum / size > bestAvg + 1e-9) {
                    bestAvg = sum / size;
                    bestStart = start;
                }
            }

            Window window = ChargingWindowFinder.findCleanest(data, hours).orElseThrow();
            assertThat(window.start()).as("start for %dh", hours).isEqualTo(at(bestStart));
            assertThat(window.cleanEnergyShare()).isCloseTo(bestAvg, within(1e-6));
        }
    }
}
