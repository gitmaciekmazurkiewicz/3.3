# Zasady projektu

1. Wszystkie teksty widoczne dla użytkownika (nagłówki, przyciski, etykiety, komunikaty błędów) pisz wyłącznie po polsku.
2. Wszystkie nazwy w kodzie (pliki, zmienne, funkcje, ścieżki API, atrybuty `data-*`) pisz po angielsku.
3. Nie dodawaj żadnych zewnętrznych zależności (`npm install`) — używaj wyłącznie wbudowanych modułów Node.js oraz czystego HTML, CSS i ES Modules.
4. Na frontendzie nie używaj `innerHTML` ani `outerHTML` — buduj DOM przez `document.createElement` oraz `textContent`.
5. Wszystko utrzymuj jako jedną aplikację w `public/index.html` (bez nowych stron `.html`), wykorzystując spójne style z `public/styles.css`.
6. Operacje na pliku `data/catalog.json` (UTF-8) wykonuj wyłącznie przez funkcje w `src/catalogStore.js` (z walidacją pól pozycji: `title`, `author`, `category`, `year`, `pages`, `description` oraz nadawaniem kolejnego `id`), a `server.mjs` ma jedynie obsługiwać HTTP i delegować do magazynu danych.
7. Odpowiedzi API muszą zwracać JSON z odpowiednim kodem statusu HTTP (`200`/`201`/`400`/`404`/`500`), walidować błędne dane wejściowe lub niepoprawny JSON statusem `400` i zawsze zwracać błędy w formacie `{ "error": "Komunikat po polsku" }`.
8. Zadbaj o spójną nawigację między ekranami (synchronizacja paska `.main-nav` z atrybutami `data-view` i routingu hash w `public/app.js`) oraz obsługę stanu, gdy wybrana pozycja nie istnieje.
9. Dla każdej nowej funkcji i endpointu dodaj testy w `test/catalog.test.js` i uruchom `node --test` przed zakończeniem pracy; testy zapisujące dane muszą działać na kopii tymczasowej (`mkdtemp` + `dataPath` / `createServer({ dataPath })`), aby nie modyfikować `data/catalog.json`.
