package com.eliascardona.books_sample.api.dto;

import com.eliascardona.books_sample.api.entity.RentalStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record RentalCreatedDto(
        UUID id,
        String vehicle,
        String pickupLocation,
        LocalDateTime pickupAt,
        LocalDateTime returnAt,
        long billableDays,
        BigDecimal totalPrice,
        RentalStatus status) {}
