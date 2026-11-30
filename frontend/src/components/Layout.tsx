import { NavLink, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="app">
      <header className="header">
        <div className="container header__inner">
          <NavLink to="/" className="brand" aria-label="GreenCharge home">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>GreenCharge</span>
          </NavLink>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end className="nav__link">
              Energy &amp; best time
            </NavLink>
            <NavLink to="/reservations" className="nav__link">
              Reservations
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="container main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          Energy data:{' '}
          <a href="https://carbonintensity.org.uk/" target="_blank" rel="noreferrer">
            Carbon Intensity API (National Energy System Operator)
          </a>
          . Clean energy = biomass, nuclear, hydro, wind and solar.
        </div>
      </footer>
    </div>
  );
}
