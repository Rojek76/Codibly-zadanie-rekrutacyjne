import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import { ErrorMessage } from '../components/StatusMessage';
import { I18nProvider, translate, useI18n } from './I18nProvider';
import { en, pl } from './messages';

describe('translations', () => {
  it('have the same keys in both languages', () => {
    expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort());
  });

  it('fill in placeholders', () => {
    expect(translate(en, 'day.partial', { slots: 20, expected: 48 })).toBe('Partial data: 20/48 half-hours');
    expect(translate(pl, 'hours', { n: 3 })).toBe('3 h');
  });
});

function Switcher() {
  const { t, lang, setLang } = useI18n();
  return (
    <button type="button" onClick={() => setLang(lang === 'en' ? 'pl' : 'en')}>
      {t('nav.reservations')}
    </button>
  );
}

describe('I18nProvider', () => {
  it('switches language and remembers the choice', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider lang="en">
        <Switcher />
      </I18nProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Reservations' }));

    expect(screen.getByRole('button', { name: 'Rezerwacje' })).toBeInTheDocument();
    expect(localStorage.getItem('greencharge.lang')).toBe('pl');
    expect(document.documentElement.lang).toBe('pl');
  });

  it('shows translated messages for network errors', () => {
    render(
      <I18nProvider lang="pl">
        <ErrorMessage error={new ApiError(0, null)} />
      </I18nProvider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Brak połączenia z serwerem');
  });
});
