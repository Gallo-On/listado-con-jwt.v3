import { VehicleRentalDashboard } from '~/components/vehicle-rental/dashboard';
import type { Route } from './+types/_index';

export function meta(_: Route.MetaArgs) {
  return [
    { title: 'Renta y gestión de vehículos | AutoRenta' },
    {
      name: 'description',
      content: 'Administra tu flota, consulta rentas y da seguimiento a tus vehículos.',
    },
  ];
}

export default function HomeRoute() {
  return <VehicleRentalDashboard />;
}
