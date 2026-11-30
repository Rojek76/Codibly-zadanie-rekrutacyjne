# GreenCharge ⚡🌿

Aplikacja webowa dla kierowców samochodów elektrycznych w Wielkiej Brytanii:

1. pokazuje, jak „zielony” jest miks energetyczny dziś, jutro i pojutrze,
2. znajduje najczystszy moment na ładowanie (1–6 h),
3. pozwala zarezerwować konkretną ładowarkę na wybrany termin i zarządzać rezerwacjami.

Zadanie rekrutacyjne Codibly IT Academy 2026.

| | |
|---|---|
| **Aplikacja** | https://codibly-zadanie-rekrutacyjne.vercel.app |
| **API** | https://greencharger-api.onrender.com (np. [`/api/energy/mix`](https://greencharger-api.onrender.com/api/energy/mix)) |

> Backend działa na darmowym planie Render, który usypia serwis po ~15 min bezczynności.
> Pierwsze wejście może trwać do minuty - aplikacja pokazuje wtedy komunikat, że serwer się wybudza.

---

## Spis treści

- [Funkcje](#funkcje)
- [Technologie](#technologie)
- [Uruchomienie lokalne](#uruchomienie-lokalne)
- [API](#api)
- [Najważniejsze decyzje projektowe](#najważniejsze-decyzje-projektowe)
- [Testy](#testy)
- [Dodatki od siebie](#dodatki-od-siebie)
- [Wdrożenie](#wdrożenie)
- [Ograniczenia i co dalej](#ograniczenia-i-co-dalej)

---

## Funkcje

**Miks energetyczny** - karty dla trzech dni z udziałem czystej energii (biomasa, atom, woda, wiatr, słońce),
wyróżnieniem najczystszego dnia i trzema głównymi źródłami. Pod spodem wykres 100% pokazujący udział każdego źródła
(czyste źródła po lewej, więc „zieloną” część łatwo porównać między dniami) oraz ta sama informacja jako tabela.

**Najlepsze okno ładowania** - użytkownik wybiera 1–6 h, aplikacja zwraca początek, koniec i średni udział czystej
energii w najczystszym oknie z prognozy na kolejne dwa dni, razem z porównaniem do średniej z tych dni.
Wynik można zarezerwować jednym kliknięciem.

**Rezerwacje** - wybór ładowarki (4 przykładowe w UK), daty, godziny i czasu trwania, lista „moich rezerwacji”
z anulowaniem, tygodniowy kalendarz zajętości wybranej ładowarki (kliknięcie wolnej godziny wypełnia formularz),
czytelne komunikaty błędów (np. zajęty termin, termin w przeszłości, brak połączenia).

## Technologie

| Część | Technologie |
|---|---|
| Backend | Java 21, Spring Boot 4 (Web MVC, Data JPA, Validation, Actuator), Flyway, RestClient |
| Baza | PostgreSQL na [Neon](https://neon.tech) |
| Frontend | React 19, TypeScript, Vite, TanStack Query, React Router, Recharts |
| Testy | JUnit 5, Mockito, AssertJ, MockMvc / Vitest, Testing Library |
| Wdrożenie | Render (backend, Docker), Vercel (frontend), GitHub Actions (CI) |

Repozytorium to monorepo z dwiema niezależnymi aplikacjami:

```
backend/    REST API (Spring Boot)          → Render
frontend/   aplikacja webowa (React + Vite) → Vercel
```

## Uruchomienie lokalne

Wymagania: **JDK 21**, **Node.js 20+**, baza PostgreSQL (np. darmowy projekt na Neon albo lokalny Postgres).
Maven nie jest potrzebny - repo zawiera Maven Wrapper.

### 1. Backend (port 8080)

```bash
cd backend
cp .env.example .env     # uzupełnij dane bazy (opis formatu w pliku)
./mvnw spring-boot:run   # Windows: .\mvnw.cmd spring-boot:run
```

Przy starcie Flyway tworzy tabele i dodaje 4 przykładowe ładowarki.
Test: http://localhost:8080/api/energy/mix

Zmienne środowiskowe (lokalnie można je trzymać w `backend/.env`):

| Zmienna | Opis |
|---|---|
| `DATABASE_URL` | JDBC URL, np. `jdbc:postgresql://HOST/neondb?sslmode=require` (bez loginu i hasła w URL) |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | dane logowania do bazy |
| `CORS_ALLOWED_ORIGINS` | adresy frontendu oddzielone przecinkami (domyślnie `http://localhost:5173`) |

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Domyślnie frontend łączy się z `http://localhost:8080`. Inny adres API ustawia się zmienną `VITE_API_URL`
(patrz `frontend/.env.example`).

### 3. Testy

```bash
cd backend && ./mvnw test     # 61 testów, nie potrzebują bazy ani internetu
cd frontend && npm test       # 45 testów
```

## API

Wszystkie błędy zwracane są w formacie [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457)
z czytelnym polem `detail`.

| Metoda | Ścieżka | Opis |
|---|---|---|
| `GET` | `/api/energy/mix` | średni miks dla dziś / jutro / pojutrze (+ udział czystej energii, kompletność danych) |
| `GET` | `/api/energy/best-window?hours=1..6` | najczystsze okno ładowania w prognozie na 2 kolejne dni |
| `GET` | `/api/chargers` | lista ładowarek |
| `GET` | `/api/reservations` | moje aktywne rezerwacje (nagłówek `X-User-Id`) |
| `POST` | `/api/reservations` | nowa rezerwacja `{chargerId, startTime, durationHours}` → `201` + `Location` |
| `DELETE` | `/api/reservations/{id}` | anulowanie → `204` |
| `GET` | `/api/reservations/calendar?from=&to=` | zajęte terminy wszystkich ładowarek (do kalendarza, max 31 dni) |

Kody błędów: `400` - niepoprawne dane, `404` - brak ładowarki / rezerwacji, `409` - termin zajęty albo rezerwacja
już się zakończyła, `422` - prognoza za krótka na żądany czas ładowania, `503` - zewnętrzne API niedostępne.

Przykład:

```bash
curl -X POST http://localhost:8080/api/reservations \
  -H "Content-Type: application/json" -H "X-User-Id: demo-user-123" \
  -d '{"chargerId":1,"startTime":"2026-12-01T10:00:00Z","durationHours":2}'
```

## Najważniejsze decyzje projektowe

### Obliczenia na danych z Carbon Intensity API

- **Dni liczone w czasie brytyjskim** (`Europe/London`). Dane dotyczą Wielkiej Brytanii, więc „dziś” to dzień w UK.
  Dzięki temu poprawnie obsłużone są też dni zmiany czasu (23 h = 46 slotów, 25 h = 50 slotów).
- **Średnia dzienna** każdego źródła to suma udziałów / liczba slotów, które przyszły. Paliwo, którego brakuje
  w jakimś slocie, liczy się w nim jako 0%.
- **Niepełne dane** (FAQ zadania): API często nie zwraca całego trzeciego dnia. Zamiast błędu zwracamy średnią
  z dostępnych slotów i pola `slotCount` / `expectedSlotCount` / `complete`, a UI pokazuje ostrzeżenie
  „Niepełne dane: 24/48 półgodzin”. Dzień bez żadnych danych ma `cleanEnergyShare: null`.
- API potrafi zwrócić slot sprzed żądanego zakresu (np. 23:30 poprzedniego dnia) - jest odfiltrowywany.

### Algorytm najlepszego okna

- Szukamy w prognozie na **jutro i pojutrze** (czas UK) - dosłownie „dwa kolejne dni” z treści zadania.
- `N` godzin = `2N` kolejnych półgodzinnych slotów. Algorytm to **okno przesuwne** - jedno przejście po danych,
  O(n) zamiast O(n·k).
- Okno **może przechodzić przez północ**, ale **nigdy nie łączy slotów przez dziurę w danych** (sprawdzamy, czy
  `slot[i].from == slot[i-1].to`) - inaczej „3 h ładowania” mogłyby w rzeczywistości trwać dłużej.
- Przy remisie wygrywa **wcześniejsze** okno.
- Jeśli prognoza nie ma wystarczająco długiego ciągu danych → `422` z wyjaśnieniem.
- Algorytm jest w osobnej klasie bez Springa (`ChargingWindowFinder`), więc łatwo go testować; jeden z testów
  porównuje wynik z rozwiązaniem „brute force” dla każdej długości 1–6 h.

### Rezerwacje

- **Reguły**: start nie w przeszłości, o pełnej godzinie albo w pół do (tak jak sloty prognozy), 1–6 pełnych godzin,
  maksymalnie 30 dni do przodu.
- **Brak nakładania się terminów tej samej ładowarki** jest pilnowany w dwóch miejscach:
  1. serwis sprawdza kolizję przed zapisem (czytelny błąd `409`),
  2. baza ma ograniczenie `EXCLUDE USING gist (charger_id WITH =, tstzrange(start, end) WITH &&)`.
     Samo sprawdzenie w kodzie nie wystarcza przy dwóch równoczesnych żądaniach - oba przeszłyby walidację.
     Sprawdzone ręcznie: z 8 równoczesnych rezerwacji tego samego terminu przechodzi dokładnie 1.
- Rezerwacje „styk w styk” (10–12 i 12–13) są dozwolone - przedziały są prawostronnie otwarte `[start, end)`.
- **Anulowanie zmienia status** na `CANCELLED` (z datą), zamiast kasować wiersz - zostaje historia,
  a ograniczenie w bazie dotyczy tylko aktywnych rezerwacji, więc anulowany termin od razu jest wolny.
- Czas przechowywany jako `timestamptz` (UTC). API przyjmuje i zwraca ISO-8601, frontend pokazuje czas
  w strefie użytkownika (z oznaczeniem strefy).

### Użytkownik bez logowania

Zadanie nie wymaga kont, a logowanie byłoby dużym kosztem (rejestracja, hasła, sesje) bez wartości dla oceny
głównych funkcji. Frontend generuje więc losowe ID (`crypto.randomUUID()`), trzyma je w `localStorage` i wysyła
w nagłówku `X-User-Id`. Backend używa go tylko do ustalenia, które rezerwacje są „moje” (lista, anulowanie,
wyróżnienie w kalendarzu). W kalendarzu cudze rezerwacje widać wyłącznie jako „zajęte”, bez żadnych danych.
To **nie jest** uwierzytelnianie - przy prawdziwym wdrożeniu nagłówek zastąpiłby token (np. JWT),
a reszta kodu pozostałaby bez zmian.

### Architektura backendu

- Pakiety według funkcji (`energy`, `charger`, `reservation`, `config`), a nie warstw - wszystko o rezerwacjach jest
  w jednym miejscu.
- Kontroler → serwis → repozytorium, DTO jako `record`y, encje nie wychodzą poza serwis.
- `Clock` i strefa czasowa są wstrzykiwane - testy używają stałego czasu.
- Jeden `@RestControllerAdvice` mapuje wyjątki na Problem Details, w tym czytelne komunikaty walidacji.
- Schemat bazy tylko przez migracje Flyway (`ddl-auto: validate`), dane przykładowe w `V2__seed_chargers.sql`.

### Frontend

- TanStack Query do danych z API (cache, ponawianie, stany ładowania/błędu), bez globalnego store'a - stan
  serwera jest w cache, a stan formularza lokalnie w stronie.
- Własne style (CSS + zmienne) zamiast biblioteki komponentów - mały bundle i pełna kontrola nad trybem ciemnym.
- Strony ładowane leniwie - Recharts (~120 kB gzip) pobiera się tylko na stronie z wykresem.

## Testy

Testy skupiają się na tym, co **najłatwiej zepsuć i najdrożej przeoczyć**: logice obliczeń i regułach rezerwacji.

**Backend - 61 testów** (`./mvnw test`, bez bazy i internetu):

| Co | Dlaczego |
|---|---|
| `ChargingWindowFinder` - przejście przez północ, dziury w danych, remis, za mało danych, porównanie z brute force dla 1–6 h | serce aplikacji; błędy „o jeden slot” są tu bardzo łatwe |
| `EnergyMixService` - średnie, brakujące paliwa, niepełne dni, slot sprzed zakresu, czas letni, dzień zmiany czasu | wymaganie z FAQ (niepełne dane) i pułapki stref czasowych |
| `ReservationService` - przeszłość, 1–6 h, pełne/pół godziny, 30 dni, kolizja, wyścig (constraint w bazie), anulowanie, prywatność kalendarza | reguły biznesowe z treści zadania |
| Kontrolery (`@WebMvcTest`) - kody HTTP, walidacja, format JSON i błędów | kontrakt, na którym polega frontend |
| `CarbonIntensityClient` (`MockRestServiceServer`) - parsowanie, błędne sloty, awaria API | zewnętrzna zależność, której nie kontrolujemy |

Ograniczenie `EXCLUDE` w PostgreSQL nie ma testu automatycznego (potrzebny byłby Postgres w Testcontainers,
a środowisko developerskie nie miało Dockera) - zostało sprawdzone ręcznie na bazie Neon, opis wyżej.

**Frontend - 45 testów** (`npm test`):

| Co | Dlaczego |
|---|---|
| Formularz rezerwacji - wysyłane dane (konwersja czasu lokalnego na UTC), komunikat przy zajętym terminie, blokada przeszłości | najważniejsza interakcja użytkownika |
| Lista rezerwacji - podział na nadchodzące/zakończone, anulowanie z potwierdzeniem | operacja nieodwracalna |
| Formularz najlepszego okna z zamockowanym API, karty dni (najczystszy dzień, niepełne dane) | czy wynik jest czytelnie pokazany |
| Kalendarz (podział rezerwacji przez północ), eksport .ics/CSV, link z najlepszego okna | logika łatwa do zepsucia, trudna do zauważenia „na oko” |
| Klient API i tłumaczenia (te same klucze w PL i EN) | obsługa błędów w jednym miejscu |

Testy uruchamiają się automatycznie w GitHub Actions przy każdym pushu (`.github/workflows/ci.yml`).

## Dodatki od siebie

- 🌗 **Tryb jasny i ciemny** - domyślnie wg systemu, przełącznik w nagłówku, wybór zapamiętany i nakładany przed
  pierwszym renderem (bez mignięcia).
- 🇵🇱 🇬🇧 **Polski i angielski** - cała aplikacja, łącznie z formatem dat i liczb; domyślnie wg języka przeglądarki.
- 📅 **Eksport do kalendarza (.ics)** - wszystkie nadchodzące rezerwacje albo pojedyncza, działa z Google, Apple
  i Outlook; **eksport CSV**.
- ⚡ **„Zarezerwuj ten czas”** - z wyniku najlepszego okna jednym kliknięciem do uzupełnionego formularza.
- 🗓️ **Interaktywny kalendarz** - kliknięcie wolnej godziny wypełnia formularz.
- 📊 **Porównanie** wyniku najlepszego okna ze średnią z prognozowanych dni („o 8,2 p.p. więcej niż średnio”).
- 📱 **Responsywny layout** (telefon, tablet, desktop).
- ♿ **Dostępność** - tabela jako alternatywa dla wykresu, etykiety ARIA, obsługa klawiatury, widoczny focus.
- 💤 Komunikat o **wybudzaniu serwera** na darmowym hostingu zamiast „wiecznego” ładowania.
- 🔒 Ochrona przed **podwójną rezerwacją** przy równoczesnych żądaniach (ograniczenie w bazie).
- ✅ **CI** w GitHub Actions.

## Wdrożenie

| Część | Gdzie | Konfiguracja |
|---|---|---|
| Baza | Neon (PostgreSQL, Frankfurt) | migracje Flyway przy starcie backendu |
| Backend | Render, Web Service z `backend/Dockerfile` | `render.yaml`; zmienne: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CORS_ALLOWED_ORIGINS` |
| Frontend | Vercel, katalog `frontend/` | zmienna `VITE_API_URL`; `vercel.json` przekierowuje ścieżki SPA na `index.html` |

Backend i baza są w tym samym regionie (Frankfurt), żeby ograniczyć opóźnienia zapytań.

## Ograniczenia i co dalej

- Komunikaty błędów generowane przez backend są po angielsku; najczęstsze (zajęty termin, przeszłość, brak sieci)
  frontend tłumaczy sam. Pełne rozwiązanie: `Accept-Language` + `MessageSource` po stronie API.
- Brak cache'u odpowiedzi Carbon Intensity API - przy większym ruchu warto cache'ować je na ~5–30 min
  (prognoza zmienia się co pół godziny).
- Prawdziwe konta użytkowników zamiast anonimowego ID (patrz wyżej).
- Test integracyjny ograniczenia `EXCLUDE` z Testcontainers.
- Wizualizacja prognozy co pół godziny (wykres liniowy udziału czystej energii) z zaznaczonym najlepszym oknem.
