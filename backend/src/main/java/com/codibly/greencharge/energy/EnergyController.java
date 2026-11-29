package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.dto.ChargingWindowResponse;
import com.codibly.greencharge.energy.dto.DailyMixResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/energy")
public class EnergyController {

    private static final String HOURS_MESSAGE = "Charging time must be between 1 and 6 full hours";

    private final EnergyMixService energyMixService;
    private final ChargingWindowService chargingWindowService;

    public EnergyController(EnergyMixService energyMixService, ChargingWindowService chargingWindowService) {
        this.energyMixService = energyMixService;
        this.chargingWindowService = chargingWindowService;
    }

    /**
     * Average energy mix for today, tomorrow and the day after (UK local time).
     */
    @GetMapping("/mix")
    public List<DailyMixResponse> getDailyMix() {
        return energyMixService.getDailyMix();
    }

    /**
     * Cleanest time to charge for the given number of full hours (1-6), based on the 2-day forecast.
     */
    @GetMapping("/best-window")
    public ChargingWindowResponse getBestWindow(
            @RequestParam
            @Min(value = ChargingWindowService.MIN_HOURS, message = HOURS_MESSAGE)
            @Max(value = ChargingWindowService.MAX_HOURS, message = HOURS_MESSAGE)
            int hours) {
        return chargingWindowService.findBestWindow(hours);
    }
}
