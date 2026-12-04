package com.eliascardona.books_sample.api.command;

public record EnviarCoordenadasAwsCommand(
    String idVehiculo,
    String coordenadas
) {}
