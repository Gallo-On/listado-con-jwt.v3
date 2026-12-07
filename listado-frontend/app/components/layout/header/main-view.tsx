import { Link } from 'react-router';
import { CarFront, ClipboardList, MapPinned } from 'lucide-react';

export function GenericHeader() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link to="/" className="flex items-center gap-3" aria-label="AutoRenta, inicio">
          <span className="grid size-10 place-items-center rounded-xl bg-slate-950 text-white">
            <CarFront className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-slate-950">AutoRenta</span>
            <span className="block text-xs text-slate-500">Gestión de flota</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-6" aria-label="Navegación principal">
          <Link
            to="/"
            className="hidden text-sm font-medium text-slate-700 hover:text-blue-700 sm:inline"
          >
            Panel
          </Link>
          <a
            href="/#flota"
            className="hidden text-sm font-medium text-slate-700 hover:text-blue-700 sm:inline"
          >
            Vehículos
          </a>
          <a
            href="/#rentas"
            className="hidden text-sm font-medium text-slate-700 hover:text-blue-700 md:inline"
          >
            Rentas
          </a>
          <a
            href="/#administracion"
            className="hidden text-sm font-medium text-slate-700 hover:text-blue-700 lg:inline"
          >
            Administración
          </a>
          <Link
            to="/admin-rentas"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:text-blue-700"
          >
            <ClipboardList className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Órdenes</span>
          </Link>
          <Link
            to="/mapas"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <MapPinned className="size-4" aria-hidden="true" />
            <span>Seguimiento</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
