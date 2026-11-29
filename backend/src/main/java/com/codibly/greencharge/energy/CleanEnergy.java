package com.codibly.greencharge.energy;

import java.util.Map;
import java.util.Set;

/**
 * Definition of "clean" energy used across the app (as given in the task).
 */
public final class CleanEnergy {

    public static final Set<String> CLEAN_FUELS = Set.of("biomass", "nuclear", "hydro", "wind", "solar");

    private CleanEnergy() {
    }

    /**
     * Sum of the percentages of clean fuels in a single generation mix.
     */
    public static double share(Map<String, Double> mix) {
        return mix.entrySet().stream()
                .filter(e -> CLEAN_FUELS.contains(e.getKey()))
                .mapToDouble(Map.Entry::getValue)
                .sum();
    }

    static double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
