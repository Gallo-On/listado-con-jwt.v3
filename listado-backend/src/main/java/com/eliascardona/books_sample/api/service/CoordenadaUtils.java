package com.eliascardona.books_sample.api.service;

/**
 * Utilidad simple para validar y separar coordenadas en formato "latitud,longitud".
 */
public final class CoordenadaUtils {

    private CoordenadaUtils() {
    }

    public static double[] parseLatLng(String coordenadas) {
        if (coordenadas == null || coordenadas.isBlank()) {
            throw new IllegalArgumentException("Las coordenadas son obligatorias (formato: latitud,longitud)");
        }

        String[] parts = coordenadas.trim().split(",");
        if (parts.length != 2) {
            throw new IllegalArgumentException("Formato de coordenadas invalido. Usa: latitud,longitud (ej. 21.8853,-102.2916)");
        }

        try {
            double lat = Double.parseDouble(parts[0].trim());
            double lng = Double.parseDouble(parts[1].trim());

            if (lat < -90.0 || lat > 90.0 || lng < -180.0 || lng > 180.0) {
                throw new IllegalArgumentException("Coordenadas fuera de rango valido (lat [-90,90], lng [-180,180])");
            }

            return new double[]{lat, lng};
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Las coordenadas deben ser numericas: latitud,longitud");
        }
    }

    public static String normalize(double lat, double lng) {
        return lat + "," + lng;
    }
}
