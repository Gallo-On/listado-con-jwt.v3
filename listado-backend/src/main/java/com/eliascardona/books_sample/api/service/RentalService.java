package com.eliascardona.books_sample.api.service;

import com.eliascardona.books_sample.api.command.CreateRentalCommand;
import com.eliascardona.books_sample.api.dto.AdminRentalDto;
import com.eliascardona.books_sample.api.dto.RentalCreatedDto;
import com.eliascardona.books_sample.api.entity.Rental;
import com.eliascardona.books_sample.api.entity.RentalStatus;
import com.eliascardona.books_sample.api.entity.Vehicle;
import com.eliascardona.books_sample.api.entity.VehicleStatus;
import com.eliascardona.books_sample.api.repository.RentalRepository;
import com.eliascardona.books_sample.api.repository.VehicleRepository;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RentalService {

    private static final long SECONDS_PER_BILLABLE_DAY = 24 * 60 * 60;
    private static final ZoneId BUSINESS_TIME_ZONE = ZoneId.of("America/Mexico_City");

    private final RentalRepository rentalRepository;
    private final VehicleRepository vehicleRepository;

    public RentalService(
            RentalRepository rentalRepository, VehicleRepository vehicleRepository) {
        this.rentalRepository = rentalRepository;
        this.vehicleRepository = vehicleRepository;
    }

    @Transactional
    public RentalCreatedDto create(CreateRentalCommand command) {
        validatePeriod(command.pickupAt(), command.returnAt());

        UUID vehicleId = command.vehicleId();
        Vehicle vehicle = vehicleRepository.findByIdForUpdate(vehicleId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "El vehículo seleccionado ya no existe."));

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw unavailable();
        }
        if (!vehicle.getLocation().equals(command.pickupLocation().trim())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La ubicación seleccionada no corresponde al vehículo.");
        }

        boolean alreadyBooked =
                rentalRepository.existsByVehicle_IdAndStatusAndPickupAtLessThanAndReturnAtGreaterThan(
                        vehicleId,
                        RentalStatus.CONFIRMED,
                        command.returnAt(),
                        command.pickupAt());
        if (alreadyBooked) {
            throw unavailable();
        }

        long seconds = Duration.between(command.pickupAt(), command.returnAt()).getSeconds();
        long billableDays = Math.max(
                1, (seconds + SECONDS_PER_BILLABLE_DAY - 1) / SECONDS_PER_BILLABLE_DAY);
        BigDecimal totalPrice = vehicle.getDailyRate().multiply(BigDecimal.valueOf(billableDays));

        Rental rental = new Rental();
        rental.setVehicle(vehicle);
        rental.setCustomerName(command.customerName().trim());
        rental.setCustomerEmail(command.customerEmail().trim().toLowerCase());
        rental.setPickupLocation(vehicle.getLocation());
        rental.setPickupAt(command.pickupAt());
        rental.setReturnAt(command.returnAt());
        rental.setBillableDays(billableDays);
        rental.setTotalPrice(totalPrice);
        rental.setStatus(RentalStatus.CONFIRMED);
        rental.setCreatedAt(LocalDateTime.now(BUSINESS_TIME_ZONE));

        Rental created = rentalRepository.saveAndFlush(rental);
        return new RentalCreatedDto(
                created.getId(),
                vehicle.getMake() + " " + vehicle.getModel(),
                created.getPickupLocation(),
                created.getPickupAt(),
                created.getReturnAt(),
                created.getBillableDays(),
                created.getTotalPrice(),
                created.getStatus());
    }

    @Transactional(readOnly = true)
    public List<AdminRentalDto> findAllForAdmin() {
        return rentalRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(rental -> new AdminRentalDto(
                        rental.getId(),
                        rental.getCustomerName(),
                        rental.getCustomerEmail(),
                        rental.getVehicle().getMake() + " " + rental.getVehicle().getModel(),
                        rental.getVehicle().getPlate(),
                        rental.getPickupLocation(),
                        rental.getPickupAt(),
                        rental.getReturnAt(),
                        rental.getBillableDays(),
                        rental.getTotalPrice(),
                        rental.getStatus(),
                        rental.getCreatedAt()))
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

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(
                HttpStatus.CONFLICT, "Este vehículo ya no está disponible para esas fechas.");
    }
}
