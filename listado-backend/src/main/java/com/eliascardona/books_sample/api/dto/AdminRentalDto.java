package com.eliascardona.books_sample.api.dto;

import com.eliascardona.books_sample.api.entity.RentalStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AdminRentalDto(
        UUID id,
        String customerName,
        String customerEmail,
        String vehicle,
        String plate,
        String pickupLocation,
        LocalDateTime pickupAt,
        LocalDateTime returnAt,
        long billableDays,
        BigDecimal totalPrice,
        RentalStatus status,
        LocalDateTime createdAt) {}
