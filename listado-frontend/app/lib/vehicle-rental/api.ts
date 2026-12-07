import { apiClient } from '~/lib/infrastructure/api/client';

export type VehicleStatus = 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE';

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  category: string;
  dailyRate: number;
  seats: number;
  transmission: string;
  location: string;
  status: VehicleStatus;
};

export type RentalSearch = {
  pickupAt: string;
  returnAt: string;
  location: string;
};

export type CreateRentalRequest = RentalSearch & {
  vehicleId: string;
  customerName: string;
  customerEmail: string;
};

export type RentalConfirmation = {
  id: string;
  vehicle: string;
  pickupLocation: string;
  pickupAt: string;
  returnAt: string;
  billableDays: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
};

export type AdminRental = {
  id: string;
  customerName: string;
  customerEmail: string;
  vehicle: string;
  plate: string;
  pickupLocation: string;
  pickupAt: string;
  returnAt: string;
  billableDays: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  createdAt: string;
};

export function getVehicles(): Promise<Vehicle[]> {
  return apiClient.get('/vehicles');
}

export function getVehicleLocations(): Promise<string[]> {
  return apiClient.get('/vehicles/locations');
}

export function getAvailableVehicles(search: RentalSearch): Promise<Vehicle[]> {
  return apiClient.get('/vehicles/available', {}, search);
}

export function createRental(
  request: CreateRentalRequest
): Promise<RentalConfirmation> {
  return apiClient.post('/rentals', request);
}
