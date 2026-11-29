package com.codibly.greencharge.energy.client;

import java.time.Instant;
import java.util.Map;

/**
 * One half-hour slot of the GB generation mix.
 *
 * @param from start of the slot (inclusive)
 * @param to   end of the slot (exclusive)
 * @param mix  fuel name (lower case, as returned by the API) to percentage of total generation
 */
public record GenerationInterval(Instant from, Instant to, Map<String, Double> mix) {

    public GenerationInterval {
        mix = Map.copyOf(mix);
    }
}
