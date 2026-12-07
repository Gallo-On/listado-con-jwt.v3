import {
  CalendarClock,
  CarFront,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { data, redirect, useLoaderData, useRevalidator } from 'react-router';
import { getAccessToken } from '~/lib/infrastructure/auth/utils';
import type { AdminRental } from '~/lib/vehicle-rental/api';
import type { Route } from './+types/admin-rentas';

export function meta(_: Route.MetaArgs) {
  return [
    { title: 'Órdenes y clientes | AutoRenta' },
    {
      name: 'description',
      content:
        'Consulta las reservas y los datos de clientes con acceso administrativo.',
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const accessToken = await getAccessToken(request);
  if (typeof accessToken !== 'string' || !accessToken) {
    throw redirect('/login');
  }

  const apiBase = process.env.SERVER_API_URL ?? 'http://localhost:8082/api/';
  const normalizedApiBase = apiBase.endsWith('/') ? apiBase : `${apiBase}/`;
  let response: Response;
  try {
    response = await fetch(new URL('rentals/admin', normalizedApiBase), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new Response(
      'No se pudo conectar con el servicio de administración.',
      {
        status: 503,
      }
    );
  }

  if (response.status === 401) {
    throw redirect('/login');
  }
  if (response.status === 403) {
    return data({ rentals: [] as AdminRental[], accessDenied: true });
  }
  if (!response.ok) {
    throw new Response(
      'El servicio de reservas no pudo completar la consulta.',
      {
        status: 502,
      }
    );
  }

  const rentals: unknown = await response.json();
  if (!Array.isArray(rentals)) {
    throw new Response(
      'El servicio devolvió un listado de reservas inválido.',
      {
        status: 502,
      }
    );
  }

  return data({ rentals: rentals as AdminRental[], accessDenied: false });
}

const currency = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);

function formatLocalDateTime(value: string) {
  const [date = '', time = ''] = value.split('T');
  const [year = '', month = '', day = ''] = date.split('-');
  return `${day}/${month}/${year} ${time.slice(0, 5)}`;
}

function statusLabel(status: AdminRental['status']) {
  if (status === 'COMPLETED') return 'Finalizada';
  if (status === 'CANCELLED') return 'Cancelada';
  return 'Confirmada';
}

export default function AdminRentalsRoute() {
  const { rentals, accessDenied } = useLoaderData<typeof loader>();
  const [query, setQuery] = useState('');
  const revalidator = useRevalidator();
  const filteredRentals = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('es-MX');
    if (!search) return rentals;

    return rentals.filter((rental) =>
      [
        rental.customerName,
        rental.customerEmail,
        rental.vehicle,
        rental.plate,
        rental.pickupLocation,
      ]
        .join(' ')
        .toLocaleLowerCase('es-MX')
        .includes(search)
    );
  }, [query, rentals]);

  const confirmedCount = rentals.filter(
    (rental) => rental.status === 'CONFIRMED'
  ).length;
  const completedCount = rentals.filter(
    (rental) => rental.status === 'COMPLETED'
  ).length;

  if (accessDenied) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <ShieldAlert
            className="mx-auto size-10 text-amber-700"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-2xl font-bold text-slate-950">
            Acceso reservado a administración
          </h1>
          <p className="mt-2 text-slate-700">
            Tu cuenta inició sesión, pero no tiene asignado el rol ADMIN de
            Keycloak.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-12">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold tracking-[0.16em] text-blue-700 uppercase">
              Centro de control
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Órdenes y clientes
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Consulta quién reservó, el vehículo elegido y los detalles de cada
              renta.
            </p>
          </div>
          <button
            type="button"
            onClick={() => revalidator.revalidate()}
            disabled={revalidator.state !== 'idle'}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700 disabled:cursor-wait disabled:opacity-60 md:self-auto">
            <RefreshCw className="size-4" aria-hidden="true" />
            Actualizar
          </button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <SummaryCard
            icon={<ClipboardList className="size-5" aria-hidden="true" />}
            label="Reservas totales"
            value={rentals.length}
          />
          <SummaryCard
            icon={<CheckCircle2 className="size-5" aria-hidden="true" />}
            label="Confirmadas"
            value={confirmedCount}
          />
          <SummaryCard
            icon={<Users className="size-5" aria-hidden="true" />}
            label="Finalizadas"
            value={completedCount}
          />
        </div>

        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Reservas registradas
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredRentals.length} de {rentals.length} órdenes
              </p>
            </div>
            <label className="relative block w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <span className="sr-only">
                Buscar por cliente, correo o vehículo
              </span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar cliente, correo o vehículo"
                className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {filteredRentals.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Users
                className="mx-auto size-10 text-slate-300"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-semibold text-slate-900">
                {rentals.length === 0
                  ? 'Aún no hay reservas'
                  : 'No encontramos coincidencias'}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {rentals.length === 0
                  ? 'Las nuevas órdenes aparecerán aquí cuando un cliente reserve un vehículo.'
                  : 'Prueba con otro nombre, correo, placa o sucursal.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Cliente</th>
                    <th className="px-5 py-3 font-semibold">Vehículo</th>
                    <th className="px-5 py-3 font-semibold">Sucursal</th>
                    <th className="px-5 py-3 font-semibold">Periodo</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRentals.map((rental) => (
                    <tr
                      key={rental.id}
                      className="align-top hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {rental.customerName}
                        </p>
                        <p className="mt-1 text-slate-500">
                          {rental.customerEmail}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-2">
                          <CarFront
                            className="mt-0.5 size-4 shrink-0 text-blue-700"
                            aria-hidden="true"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {rental.vehicle}
                            </p>
                            <p className="mt-1 text-slate-500">
                              {rental.plate}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="size-4 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          {rental.pickupLocation}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock
                            className="size-4 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span>
                            {formatLocalDateTime(rental.pickupAt)}
                            <br />
                            <span className="text-slate-500">
                              hasta {formatLocalDateTime(rental.returnAt)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                          <CircleDollarSign
                            className="size-4 text-emerald-700"
                            aria-hidden="true"
                          />
                          {currency(rental.totalPrice)}
                        </p>
                        <p className="mt-1 text-slate-500">
                          {rental.billableDays} días
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            rental.status === 'CONFIRMED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rental.status === 'COMPLETED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}>
                          {statusLabel(rental.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
        {icon}
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-black text-slate-950">{value}</p>
      </div>
    </article>
  );
}
