import { NavLink, Outlet } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { ThemeToggle } from './ThemeToggle';

export function Layout() {
  const { t, lang, setLang } = useI18n();

  return (
    <div className="app">
      <header className="header">
        <div className="container header__inner">
          <NavLink to="/" className="brand" aria-label="GreenCharge">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>GreenCharge</span>
          </NavLink>
          <nav className="nav" aria-label={t('nav.main')}>
            <NavLink to="/" end className="nav__link">
              {t('nav.energy')}
            </NavLink>
            <NavLink to="/reservations" className="nav__link">
              {t('nav.reservations')}
            </NavLink>
          </nav>
          <div className="header__actions">
            <ThemeToggle />
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => setLang(lang === 'en' ? 'pl' : 'en')}
              aria-label={t('lang.switchLabel')}
              lang={lang === 'en' ? 'pl' : 'en'}
            >
              {t('lang.switch')}
            </button>
          </div>
        </div>
      </header>

      <main className="container main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          {t('footer.data')}{' '}
          <a href="https://carbonintensity.org.uk/" target="_blank" rel="noreferrer">
            Carbon Intensity API (National Energy System Operator)
          </a>
          . {t('footer.clean')}
        </div>
      </footer>
    </div>
  );
}
