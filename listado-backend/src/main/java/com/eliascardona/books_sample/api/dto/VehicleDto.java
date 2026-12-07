package com.eliascardona.books_sample.api.dto;

import com.eliascardona.books_sample.api.entity.VehicleStatus;
import java.math.BigDecimal;
import java.util.UUID;

public record VehicleDto(
        UUID id,
        String make,
        String model,
        int year,
        String plate,
        String category,
        BigDecimal dailyRate,
        int seats,
        String transmission,
        String location,
        VehicleStatus status) {}
