import { NavLink } from 'react-router-dom';

const items = [
  ['Dashboard', '/dashboard'],
  ['Users', '/users'],
  ['Barbers', '/barbers'],
  ['Services', '/services'],
  ['Bookings', '/bookings'],
  ['Revenue', '/revenue']
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">Barber Admin</div>
      <nav>
        {items.map(([label, path]) => (
          <NavLink key={path} to={path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
