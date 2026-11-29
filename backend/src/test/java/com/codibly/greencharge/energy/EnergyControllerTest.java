package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.EnergyDataUnavailableException;
import com.codibly.greencharge.energy.dto.ChargingWindowResponse;
import com.codibly.greencharge.energy.dto.DailyMixResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(EnergyController.class)
class EnergyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EnergyMixService energyMixService;

    @MockitoBean
    private ChargingWindowService chargingWindowService;

    @Test
    void returnsDailyMix() throws Exception {
        when(energyMixService.getDailyMix()).thenReturn(List.of(new DailyMixResponse(
                LocalDate.parse("2026-11-29"), Map.of("wind", 50.0, "gas", 50.0), 50.0, 48, 48, true)));

        mockMvc.perform(get("/api/energy/mix"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].date").value("2026-11-29"))
                .andExpect(jsonPath("$[0].fuels.wind").value(50.0))
                .andExpect(jsonPath("$[0].cleanEnergyShare").value(50.0))
                .andExpect(jsonPath("$[0].complete").value(true));
    }

    @Test
    void returnsBestWindowWithIsoTimes() throws Exception {
        when(chargingWindowService.findBestWindow(2)).thenReturn(new ChargingWindowResponse(
                Instant.parse("2026-11-30T23:00:00Z"), Instant.parse("2026-12-01T01:00:00Z"), 2, 87.5,
                Instant.parse("2026-11-30T00:00:00Z"), Instant.parse("2026-12-02T00:00:00Z")));

        mockMvc.perform(get("/api/energy/best-window").param("hours", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.start").value("2026-11-30T23:00:00Z"))
                .andExpect(jsonPath("$.end").value("2026-12-01T01:00:00Z"))
                .andExpect(jsonPath("$.cleanEnergyShare").value(87.5));
    }

    @Test
    void rejectsHoursOutsideOneToSix() throws Exception {
        mockMvc.perform(get("/api/energy/best-window").param("hours", "7"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/energy/best-window").param("hours", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/energy/best-window").param("hours", "abc"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/energy/best-window"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mapsProviderOutageTo503() throws Exception {
        when(energyMixService.getDailyMix()).thenThrow(new EnergyDataUnavailableException("down"));

        mockMvc.perform(get("/api/energy/mix"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.detail").exists());
    }

    @Test
    void mapsMissingForecastTo422() throws Exception {
        when(chargingWindowService.findBestWindow(6)).thenThrow(new NoChargingWindowException(6));

        mockMvc.perform(get("/api/energy/best-window").param("hours", "6"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.title").value("Not enough forecast data"));
    }
}
