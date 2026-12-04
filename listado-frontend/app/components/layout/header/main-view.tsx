import { Link } from 'react-router';

export function GenericHeader() {
  return (
    <div className="w-full rounded-md shadow-md">
      <div className="flex justify-between p-4">
        <h2 className="text-lg font-bold italic">My happy chat</h2>
        <nav className="flex items-center">
          <Link to="/mapas" className="text-sm font-medium hover:underline">
            Mapa de vehículos
          </Link>
        </nav>
      </div>
    </div>
  );
}
