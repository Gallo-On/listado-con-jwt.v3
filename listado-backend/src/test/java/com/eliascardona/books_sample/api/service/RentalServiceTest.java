package com.eliascardona.books_sample.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.eliascardona.books_sample.api.command.CreateRentalCommand;
import com.eliascardona.books_sample.api.dto.RentalCreatedDto;
import com.eliascardona.books_sample.api.entity.Rental;
import com.eliascardona.books_sample.api.entity.RentalStatus;
import com.eliascardona.books_sample.api.entity.Vehicle;
import com.eliascardona.books_sample.api.entity.VehicleStatus;
import com.eliascardona.books_sample.api.repository.RentalRepository;
import com.eliascardona.books_sample.api.repository.VehicleRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class RentalServiceTest {

    private static final ZoneId BUSINESS_TIME_ZONE = ZoneId.of("America/Mexico_City");

    @Mock
    private RentalRepository rentalRepository;

    @Mock
    private VehicleRepository vehicleRepository;

    @InjectMocks
    private RentalService rentalService;

    @Test
    void createsRentalAndRoundsPartialDaysUp() {
        UUID vehicleId = UUID.randomUUID();
        LocalDateTime pickupAt = LocalDateTime.now(BUSINESS_TIME_ZONE).plusDays(2).withNano(0);
        LocalDateTime returnAt = pickupAt.plusHours(25);
        Vehicle vehicle = availableVehicle(vehicleId);
        CreateRentalCommand command = command(vehicleId, pickupAt, returnAt);

        when(vehicleRepository.findByIdForUpdate(vehicleId)).thenReturn(Optional.of(vehicle));
        when(rentalRepository
                        .existsByVehicle_IdAndStatusAndPickupAtLessThanAndReturnAtGreaterThan(
                                vehicleId, RentalStatus.CONFIRMED, returnAt, pickupAt))
                .thenReturn(false);
        when(rentalRepository.saveAndFlush(any(Rental.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        RentalCreatedDto result = rentalService.create(command);

        assertEquals(2, result.billableDays());
        assertEquals(new BigDecimal("1780"), result.totalPrice());
        assertEquals("Toyota Corolla", result.vehicle());
    }

    @Test
    void rejectsNonPositiveRentalPeriodBeforeDatabaseAccess() {
        UUID vehicleId = UUID.randomUUID();
        LocalDateTime pickupAt = LocalDateTime.now(BUSINESS_TIME_ZONE).plusDays(2);

        assertThrows(
                ResponseStatusException.class,
                () -> rentalService.create(command(vehicleId, pickupAt, pickupAt)));

        verifyNoInteractions(vehicleRepository, rentalRepository);
    }

    @Test
    void rejectsVehicleAlreadyReservedForOverlappingPeriod() {
        UUID vehicleId = UUID.randomUUID();
        LocalDateTime pickupAt = LocalDateTime.now(BUSINESS_TIME_ZONE).plusDays(2).withNano(0);
        LocalDateTime returnAt = pickupAt.plusDays(1);
        Vehicle vehicle = availableVehicle(vehicleId);

        when(vehicleRepository.findByIdForUpdate(vehicleId)).thenReturn(Optional.of(vehicle));
        when(rentalRepository
                        .existsByVehicle_IdAndStatusAndPickupAtLessThanAndReturnAtGreaterThan(
                                vehicleId, RentalStatus.CONFIRMED, returnAt, pickupAt))
                .thenReturn(true);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> rentalService.create(command(vehicleId, pickupAt, returnAt)));

        assertEquals(409, exception.getStatusCode().value());
    }

    private Vehicle availableVehicle(UUID id) {
        Vehicle vehicle = new Vehicle();
        vehicle.setId(id);
        vehicle.setMake("Toyota");
        vehicle.setModel("Corolla");
        vehicle.setDailyRate(new BigDecimal("890"));
        vehicle.setLocation("Aguascalientes Centro");
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        return vehicle;
    }

    private CreateRentalCommand command(
            UUID vehicleId, LocalDateTime pickupAt, LocalDateTime returnAt) {
        return new CreateRentalCommand(
                vehicleId,
                "Cliente de prueba",
                "test@example.com",
                "Aguascalientes Centro",
                pickupAt,
                returnAt);
    }
}
