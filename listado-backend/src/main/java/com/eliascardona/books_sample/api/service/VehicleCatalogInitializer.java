package com.eliascardona.books_sample.api.service;

import com.eliascardona.books_sample.api.entity.Vehicle;
import com.eliascardona.books_sample.api.entity.VehicleStatus;
import com.eliascardona.books_sample.api.repository.VehicleRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class VehicleCatalogInitializer implements ApplicationRunner {

    private final VehicleRepository vehicleRepository;

    public VehicleCatalogInitializer(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (vehicleRepository.count() > 0) {
            return;
        }

        vehicleRepository.saveAll(List.of(
                createVehicle("Toyota", "Corolla", 2024, "AGS-101-A", "Sedán", 890, 5,
                        "Automático", "Aguascalientes Centro"),
                createVehicle("Nissan", "Versa", 2025, "AGS-202-B", "Sedán", 720, 5,
                        "Automático", "Aguascalientes Centro"),
                createVehicle("Mazda", "CX-5", 2023, "AGS-303-C", "SUV", 1450, 5,
                        "Automático", "Aeropuerto de Aguascalientes"),
                createVehicle("Ford", "Ranger", 2024, "AGS-404-D", "Pickup", 1850, 5,
                        "Automático", "Aguascalientes Centro")));
    }

    private Vehicle createVehicle(
            String make,
            String model,
            int year,
            String plate,
            String category,
            long dailyRate,
            int seats,
            String transmission,
            String location) {
        Vehicle vehicle = new Vehicle();
        vehicle.setMake(make);
        vehicle.setModel(model);
        vehicle.setYear(year);
        vehicle.setPlate(plate);
        vehicle.setCategory(category);
        vehicle.setDailyRate(BigDecimal.valueOf(dailyRate));
        vehicle.setSeats(seats);
        vehicle.setTransmission(transmission);
        vehicle.setLocation(location);
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        return vehicle;
    }
}
