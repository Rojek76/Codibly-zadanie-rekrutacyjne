package com.codibly.greencharge.energy;

/**
 * The forecast doesn't contain enough consecutive slots for the requested charging time.
 */
public class NoChargingWindowException extends RuntimeException {

    public NoChargingWindowException(int hours) {
        super("The forecast does not contain %d consecutive hour(s) of data to plan charging.".formatted(hours));
    }
}
