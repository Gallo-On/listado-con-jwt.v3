package com.eliascardona.books_sample.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UbicacionAwsDto(
    UUID id,
    String idVehiculo,
    String coordenadas,
    double latitud,
    double longitud,
    String trackerName,
    String estadoEnvio,
    String detalleRespuesta,
    OffsetDateTime updatedAt
) {}
