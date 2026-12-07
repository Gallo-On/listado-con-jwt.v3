package com.eliascardona.books_sample.api.command;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.UUID;

public record CreateRentalCommand(
        @NotNull UUID vehicleId,
        @NotBlank @Size(max = 120) String customerName,
        @NotBlank @Email @Size(max = 254) String customerEmail,
        @NotBlank @Size(max = 120) String pickupLocation,
        @NotNull LocalDateTime pickupAt,
        @NotNull LocalDateTime returnAt) {}
