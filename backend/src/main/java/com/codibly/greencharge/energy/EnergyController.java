package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.dto.DailyMixResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/energy")
public class EnergyController {

    private final EnergyMixService energyMixService;

    public EnergyController(EnergyMixService energyMixService) {
        this.energyMixService = energyMixService;
    }

    /**
     * Average energy mix for today, tomorrow and the day after (UK local time).
     */
    @GetMapping("/mix")
    public List<DailyMixResponse> getDailyMix() {
        return energyMixService.getDailyMix();
    }
}
