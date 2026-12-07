package com.eliascardona.books_sample.api.service;

import com.eliascardona.books_sample.api.dto.VehicleDto;
import com.eliascardona.books_sample.api.entity.RentalStatus;
import com.eliascardona.books_sample.api.entity.Vehicle;
import com.eliascardona.books_sample.api.entity.VehicleStatus;
import com.eliascardona.books_sample.api.repository.VehicleRepository;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VehicleService {

    private static final ZoneId BUSINESS_TIME_ZONE = ZoneId.of("America/Mexico_City");

    private final VehicleRepository vehicleRepository;

    public VehicleService(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    public List<VehicleDto> findAll() {
        return vehicleRepository.findAllByOrderByDailyRateAsc().stream()
                .map(this::toDto)
                .toList();
    }

    public List<String> findLocations() {
        return vehicleRepository.findLocationsByStatus(VehicleStatus.AVAILABLE);
    }

    public List<VehicleDto> findAvailable(
            LocalDateTime pickupAt, LocalDateTime returnAt, String location) {
        validatePeriod(pickupAt, returnAt);
        if (location == null || location.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona una ubicación.");
        }

        return vehicleRepository.findAvailableForPeriod(
                        VehicleStatus.AVAILABLE,
                        RentalStatus.CONFIRMED,
                        location.trim(),
                        pickupAt,
                        returnAt)
                .stream()
                .map(this::toDto)
                .toList();
    }

    private void validatePeriod(LocalDateTime pickupAt, LocalDateTime returnAt) {
        if (pickupAt == null || returnAt == null || !returnAt.isAfter(pickupAt)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La fecha de devolución debe ser posterior a la entrega.");
        }
        if (pickupAt.isBefore(LocalDateTime.now(BUSINESS_TIME_ZONE))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La fecha de entrega debe ser actual o futura.");
        }
    }

    private VehicleDto toDto(Vehicle vehicle) {
        return new VehicleDto(
                vehicle.getId(),
                vehicle.getMake(),
                vehicle.getModel(),
                vehicle.getYear(),
                vehicle.getPlate(),
                vehicle.getCategory(),
                vehicle.getDailyRate(),
                vehicle.getSeats(),
                vehicle.getTransmission(),
                vehicle.getLocation(),
                vehicle.getStatus());
    }
}
