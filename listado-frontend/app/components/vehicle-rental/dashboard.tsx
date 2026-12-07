import {
  ArrowRight,
  CalendarDays,
  CarFront,
  Check,
  Clock3,
  MapPin,
  MapPinned,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  createRental,
  getAvailableVehicles,
  getVehicleLocations,
  getVehicles,
  type RentalConfirmation,
  type RentalSearch,
  type Vehicle,
} from '~/lib/vehicle-rental/api';

type RentalPeriod = {
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
};

const categories = ['Todos', 'Sedán', 'SUV', 'Pickup'] as const;

const currency = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);

function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function defaultRentalPeriod(): RentalPeriod {
  const pickup = new Date();
  pickup.setDate(pickup.getDate() + 1);
  pickup.setHours(9, 0, 0, 0);

  const returnDate = new Date(pickup);
  returnDate.setDate(returnDate.getDate() + 2);

  return {
    pickupDate: localDateValue(pickup),
    pickupTime: '09:00',
    returnDate: localDateValue(returnDate),
    returnTime: '09:00',
  };
}

function toRentalSearch(period: RentalPeriod, location: string): RentalSearch {
  return {
    pickupAt:
      period.pickupDate && period.pickupTime
        ? `${period.pickupDate}T${period.pickupTime}`
        : '',
    returnAt:
      period.returnDate && period.returnTime
        ? `${period.returnDate}T${period.returnTime}`
        : '',
    location,
  };
}

function searchKey(search: RentalSearch) {
  return `${search.pickupAt}|${search.returnAt}|${search.location}`;
}

function rentalDuration(search: RentalSearch) {
  const milliseconds =
    new Date(search.returnAt).getTime() - new Date(search.pickupAt).getTime();
  const hours = Math.max(0, Math.floor(milliseconds / (60 * 60 * 1000)));
  const days = Math.ceil(milliseconds / (24 * 60 * 60 * 1000));

  return { hours, days };
}

function formatRentalDate(value: string) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function errorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'string') return data;
    if (typeof data === 'object' && data !== null) {
      if ('message' in data && typeof data.message === 'string') return data.message;
      if ('detail' in data && typeof data.detail === 'string') return data.detail;
    }
  }

  return error instanceof Error
    ? error.message
    : 'No fue posible comunicarse con el servicio de rentas.';
}

function statusLabel(status: Vehicle['status']) {
  if (status === 'MAINTENANCE') return 'Mantenimiento';
  if (status === 'INACTIVE') return 'Fuera de servicio';
  return 'Disponible';
}

export function VehicleRentalDashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [period, setPeriod] = useState<RentalPeriod>({
    pickupDate: '',
    pickupTime: '09:00',
    returnDate: '',
    returnTime: '09:00',
  });
  const [today, setToday] = useState('');
  const [location, setLocation] = useState('');
  const [lastSearchedKey, setLastSearchedKey] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof categories)[number]>('Todos');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [confirmation, setConfirmation] = useState<RentalConfirmation | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rentalSearch = useMemo(
    () => toRentalSearch(period, location),
    [period, location]
  );
  const currentSearchKey = searchKey(rentalSearch);
  const hasCurrentResults = lastSearchedKey === currentSearchKey;
  const filteredVehicles = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return (hasCurrentResults ? availableVehicles : []).filter((vehicle) => {
      const matchesCategory = category === 'Todos' || vehicle.category === category;
      const matchesSearch =
        !normalizedSearch ||
        `${vehicle.make} ${vehicle.model} ${vehicle.plate}`
          .toLowerCase()
          .includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [availableVehicles, category, hasCurrentResults, search]);
  const duration = rentalDuration(rentalSearch);
  const maintenanceCount = vehicles.filter(
    (vehicle) => vehicle.status === 'MAINTENANCE'
  ).length;

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      try {
        const [catalog, availableLocations] = await Promise.all([
          getVehicles(),
          getVehicleLocations(),
        ]);
        if (!active) return;

        const initialPeriod = defaultRentalPeriod();
        setToday(localDateValue(new Date()));
        const initialLocation = availableLocations[0] ?? '';
        const initialSearch = toRentalSearch(initialPeriod, initialLocation);
        setVehicles(catalog);
        setLocations(availableLocations);
        setPeriod(initialPeriod);
        setLocation(initialLocation);

        if (initialLocation) {
          setIsSearching(true);
          const available = await getAvailableVehicles(initialSearch);
          if (!active) return;
          setAvailableVehicles(available);
          setLastSearchedKey(searchKey(initialSearch));
        }
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) {
          setIsLoading(false);
          setIsSearching(false);
        }
      }
    }

    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  async function searchAvailableVehicles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const pickupAt = new Date(rentalSearch.pickupAt);
    const returnAt = new Date(rentalSearch.returnAt);
    if (
      !location ||
      Number.isNaN(pickupAt.getTime()) ||
      Number.isNaN(returnAt.getTime()) ||
      returnAt <= pickupAt
    ) {
      setError('Selecciona una ubicación y un periodo válido para consultar disponibilidad.');
      return;
    }
    if (pickupAt < new Date()) {
      setError('La fecha y hora de entrega deben ser actuales o futuras.');
      return;
    }

    setIsSearching(true);
    try {
      const available = await getAvailableVehicles(rentalSearch);
      setAvailableVehicles(available);
      setLastSearchedKey(currentSearchKey);
    } catch (searchError) {
      setAvailableVehicles([]);
      setLastSearchedKey('');
      setError(errorMessage(searchError));
    } finally {
      setIsSearching(false);
    }
  }

  async function submitRental(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedVehicle || !hasCurrentResults) return;

    setError('');
    setIsSubmitting(true);
    let createdRental: RentalConfirmation;
    try {
      createdRental = await createRental({
        ...rentalSearch,
        vehicleId: selectedVehicle.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
      });
    } catch (rentalError) {
      setError(errorMessage(rentalError));
      setIsSubmitting(false);
      return;
    }

    setConfirmation(createdRental);
    setSelectedVehicle(null);
    setCustomerName('');
    setCustomerEmail('');
    setIsSubmitting(false);

    try {
      const [catalog, available] = await Promise.all([
        getVehicles(),
        getAvailableVehicles(rentalSearch),
      ]);
      setVehicles(catalog);
      setAvailableVehicles(available);
      setLastSearchedKey(currentSearchKey);
    } catch (refreshError) {
      setError(
        `La renta se guardó, pero no se pudo actualizar el inventario: ${errorMessage(refreshError)}`
      );
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-8 md:py-10">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              AutoRenta · Reservas
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
              Encuentra tu próximo vehículo
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 md:text-base">
              Consulta autos disponibles en la base de datos y reserva por sucursal y horario.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 py-2 text-xs font-medium text-emerald-800">
            <span className="size-2 rounded-full bg-emerald-500" />
            {isLoading ? 'Conectando al inventario…' : 'Inventario conectado'}
          </span>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <p>{error}</p>
            <button type="button" onClick={() => setError('')} aria-label="Cerrar error">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {confirmation && (
          <section
            role="status"
            className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <Check className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-emerald-950">Renta confirmada y guardada</h2>
                <p className="mt-1 text-sm text-emerald-900">
                  {confirmation.vehicle} · {confirmation.pickupLocation} ·{' '}
                  {formatRentalDate(confirmation.pickupAt)} al{' '}
                  {formatRentalDate(confirmation.returnAt)}
                </p>
                <p className="mt-1 text-sm text-emerald-900">
                  {confirmation.billableDays} día(s) · Total:{' '}
                  <strong>{currency(confirmation.totalPrice)}</strong> · Folio:{' '}
                  {confirmation.id}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="self-end text-sm font-semibold text-emerald-900 underline sm:self-auto"
            >
              Cerrar
            </button>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen de inventario">
          <MetricCard
            label="Vehículos registrados"
            value={vehicles.length}
            detail="Unidades en el catálogo"
            icon={<CarFront className="size-5" />}
            tone="slate"
          />
          <MetricCard
            label="Disponibles para tu búsqueda"
            value={hasCurrentResults ? availableVehicles.length : 0}
            detail="Según sucursal y horario"
            icon={<Check className="size-5" />}
            tone="green"
          />
          <MetricCard
            label="Sucursales"
            value={locations.length}
            detail="Lugares de entrega"
            icon={<MapPin className="size-5" />}
            tone="blue"
          />
          <MetricCard
            label="En mantenimiento"
            value={maintenanceCount}
            detail="No disponibles para renta"
            icon={<Wrench className="size-5" />}
            tone="amber"
          />
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white md:p-8">
            <div className="absolute -right-12 -top-20 size-72 rounded-full border-[36px] border-white/5" />
            <div className="absolute -bottom-36 right-28 size-72 rounded-full border border-white/10" />
            <div className="relative max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
                <CalendarDays className="size-3.5 text-emerald-300" aria-hidden="true" />
                Reserva según tus fechas
              </span>
              <h2 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">
                Elige dónde y cuándo comienza tu viaje.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
                La disponibilidad se valida con las reservas existentes antes de confirmar.
              </p>
              <a
                href="#buscar"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Buscar vehículos
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 md:p-7">
            <div>
              <div className="flex size-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <MapPinned className="size-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-slate-950">
                Seguimiento de vehículos
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Consulta ubicaciones reportadas y paradas registradas en el mapa operativo.
              </p>
            </div>
            <Link
              to="/mapas"
              className="mt-6 inline-flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Abrir mapa de seguimiento
              <ArrowRight className="size-4 text-blue-700" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section id="buscar" className="scroll-mt-24 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              Disponibilidad
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              ¿Dónde y cuándo necesitas el auto?
            </h2>
          </div>
          <form
            onSubmit={searchAvailableVehicles}
            className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-5"
          >
            <label className="space-y-1.5 text-sm font-medium text-slate-700 xl:col-span-1">
              Lugar de entrega
              <select
                required
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                disabled={isLoading || locations.length === 0}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              >
                <option value="">Selecciona una sucursal</option>
                {locations.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Fecha de entrega
              <input
                required
                type="date"
                min={today || undefined}
                value={period.pickupDate}
                onChange={(event) =>
                  setPeriod((current) => ({ ...current, pickupDate: event.target.value }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Hora de entrega
              <input
                required
                type="time"
                value={period.pickupTime}
                onChange={(event) =>
                  setPeriod((current) => ({ ...current, pickupTime: event.target.value }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Fecha de devolución
              <input
                required
                type="date"
                min={period.pickupDate || today || undefined}
                value={period.returnDate}
                onChange={(event) =>
                  setPeriod((current) => ({ ...current, returnDate: event.target.value }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Hora de devolución
              <input
                required
                type="time"
                value={period.returnTime}
                onChange={(event) =>
                  setPeriod((current) => ({ ...current, returnTime: event.target.value }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <div className="flex items-end justify-between gap-4 md:col-span-2 xl:col-span-5">
              <p className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Clock3 className="size-4 text-blue-700" aria-hidden="true" />
                Duración estimada:{' '}
                {duration.hours > 0
                  ? `${duration.days} día(s) · ${duration.hours} hora(s)`
                  : 'selecciona tus fechas'}
              </p>
              <button
                type="submit"
                disabled={isLoading || isSearching || locations.length === 0}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Search className="size-4" aria-hidden="true" />
                {isSearching ? 'Buscando…' : 'Buscar autos'}
              </button>
            </div>
          </form>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                Catálogo conectado
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                Vehículos disponibles
              </h2>
              {hasCurrentResults && (
                <p className="mt-1 text-sm text-slate-500">
                  {location} · {formatRentalDate(rentalSearch.pickupAt)} al{' '}
                  {formatRentalDate(rentalSearch.returnAt)}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative block">
                <span className="sr-only">Buscar vehículo</span>
                <Search
                  className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Marca, modelo o placa"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-56"
                />
              </label>
              <label>
                <span className="sr-only">Filtrar por categoría</span>
                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as (typeof categories)[number])
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-36"
                >
                  {categories.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {isLoading || isSearching ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
              Consultando el inventario…
            </div>
          ) : !hasCurrentResults ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Search className="mx-auto size-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 font-semibold text-slate-800">
                Busca disponibilidad para tus fechas
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Cambiaste la sucursal o el horario; vuelve a buscar para actualizar los autos.
              </p>
            </div>
          ) : filteredVehicles.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredVehicles.map((vehicle, index) => (
                <article
                  key={vehicle.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`relative grid h-40 place-items-center ${
                      index % 3 === 1
                        ? 'bg-gradient-to-br from-sky-100 to-blue-200'
                        : index % 3 === 2
                          ? 'bg-gradient-to-br from-amber-50 to-orange-100'
                          : 'bg-gradient-to-br from-slate-100 to-indigo-100'
                    }`}
                  >
                    <span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-slate-700">
                      {vehicle.category}
                    </span>
                    <CarFront
                      className="size-24 stroke-[1.1] text-slate-700/80"
                      aria-hidden="true"
                    />
                    <span className="absolute bottom-3 right-4 text-xs font-medium text-slate-500">
                      {vehicle.plate}
                    </span>
                  </div>
                  <div className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-950">
                          {vehicle.make} {vehicle.model}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {vehicle.year} · {vehicle.location}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        Disponible
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-3.5" aria-hidden="true" />
                        {vehicle.seats} pasajeros
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CarFront className="size-3.5" aria-hidden="true" />
                        {vehicle.transmission}
                      </span>
                    </div>
                    <div className="flex items-end justify-between border-t border-slate-100 pt-4">
                      <p>
                        <span className="text-xl font-bold text-slate-950">
                          {currency(vehicle.dailyRate)}
                        </span>
                        <span className="text-xs text-slate-500"> / día</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedVehicle(vehicle)}
                        className="rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        Rentar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <CarFront className="mx-auto size-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 font-semibold text-slate-800">
                No hay vehículos disponibles para este horario
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Prueba otra sucursal, fecha o categoría.
              </p>
            </div>
          )}
        </section>

        <section id="administracion" className="scroll-mt-24 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              Administración
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              Inventario registrado
            </h2>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Vehículo</th>
                  <th className="px-5 py-3 font-semibold">Sucursal</th>
                  <th className="px-5 py-3 font-semibold">Placa</th>
                  <th className="px-5 py-3 font-semibold">Tarifa / día</th>
                  <th className="px-5 py-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="border-t border-slate-100">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {vehicle.make} {vehicle.model}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {vehicle.year} · {vehicle.category}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{vehicle.location}</td>
                    <td className="px-5 py-4 text-slate-600">{vehicle.plate}</td>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {currency(vehicle.dailyRate)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {statusLabel(vehicle.status)}
                    </td>
                  </tr>
                ))}
                {!isLoading && vehicles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                      No hay vehículos en el inventario.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden="true" />
            El catálogo y las reservas se consultan y guardan en la base de datos del servidor.
          </p>
        </section>
      </main>

      {selectedVehicle && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="rental-dialog-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                  Confirmar renta
                </p>
                <h2 id="rental-dialog-title" className="mt-1 text-xl font-bold text-slate-950">
                  {selectedVehicle.make} {selectedVehicle.model}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {currency(selectedVehicle.dailyRate)} por día · {location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVehicle(null)}
                aria-label="Cerrar formulario de renta"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <p>
                <strong>Entrega:</strong> {formatRentalDate(rentalSearch.pickupAt)}
              </p>
              <p className="mt-1">
                <strong>Devolución:</strong> {formatRentalDate(rentalSearch.returnAt)}
              </p>
              <p className="mt-1">
                <strong>Duración:</strong> {duration.days} día(s) ({duration.hours} horas)
              </p>
            </div>
            <form onSubmit={submitRental} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                Nombre completo
                <input
                  required
                  maxLength={120}
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  placeholder="Nombre completo"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                Correo electrónico
                <input
                  required
                  type="email"
                  maxLength={254}
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  placeholder="nombre@correo.com"
                />
              </label>
              <div className="flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3">
                <span className="text-sm text-slate-600">
                  Total estimado · {duration.days} día(s)
                </span>
                <span className="font-bold text-slate-950">
                  {currency(selectedVehicle.dailyRate * Math.max(1, duration.days))}
                </span>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Guardando reserva…' : 'Confirmar y guardar renta'}
              </button>
              <p className="text-center text-xs text-slate-500">
                La disponibilidad se vuelve a comprobar al guardar la reserva.
              </p>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  tone,
}: {
  label: string;
  value: number;
  detail: string;
  icon: ReactNode;
  tone: 'slate' | 'green' | 'blue' | 'amber';
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tones[tone]}`}>
          {icon}
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <p className="text-3xl font-bold tracking-tight text-slate-950">{value}</p>
        <p className="text-xs text-slate-500">{detail}</p>
      </div>
    </article>
  );
}
