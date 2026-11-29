package com.codibly.greencharge.energy.dto;

import java.time.LocalDate;
import java.util.Map;

/**
 * Average generation mix of one day (UK local time).
 *
 * @param date              the day
 * @param fuels             fuel -> average share in %, sorted from the biggest share
 * @param cleanEnergyShare  average share of clean energy in %, {@code null} when there is no data for the day
 * @param slotCount         number of half-hour slots the averages are based on
 * @param expectedSlotCount number of half-hour slots in a full day (48, or 46/50 on DST change days)
 * @param complete          whether data for every slot of the day was available
 */
public record DailyMixResponse(
        LocalDate date,
        Map<String, Double> fuels,
        Double cleanEnergyShare,
        int slotCount,
        int expectedSlotCount,
        boolean complete
) {
}
