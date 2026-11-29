package com.codibly.greencharge.energy.dto;

import java.time.Instant;

/**
 * The cleanest time to charge.
 *
 * @param start            start of charging
 * @param end              end of charging
 * @param durationHours    requested charging time
 * @param cleanEnergyShare average clean energy share in the window, in %
 * @param searchedFrom     beginning of the forecast period that was searched
 * @param searchedTo       end of the forecast period that was searched
 */
public record ChargingWindowResponse(
        Instant start,
        Instant end,
        int durationHours,
        double cleanEnergyShare,
        Instant searchedFrom,
        Instant searchedTo
) {
}
