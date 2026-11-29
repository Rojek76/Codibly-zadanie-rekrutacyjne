package com.codibly.greencharge.energy.client;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.carbon-intensity")
public record CarbonIntensityProperties(String baseUrl, Duration timeout) {
}
