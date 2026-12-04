package com.eliascardona.books_sample.api.command;

public record CreateRegistroParadaCommand(
    String idVehiculo,
    String coordenadas,
    String descripcion
) {}
