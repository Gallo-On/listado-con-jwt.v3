package com.eliascardona.books_sample.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RegistroParadaDto(
    UUID id,
    String idVehiculo,
    String coordenadas,
    double latitud,
    double longitud,
    String descripcion,
    OffsetDateTime createdAt
) {}
