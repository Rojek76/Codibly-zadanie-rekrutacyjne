package com.codibly.greencharge.energy.client;

/**
 * Thrown when the external Carbon Intensity API can't be reached or returns something we can't use.
 */
public class EnergyDataUnavailableException extends RuntimeException {

    public EnergyDataUnavailableException(String message) {
        super(message);
    }

    public EnergyDataUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
