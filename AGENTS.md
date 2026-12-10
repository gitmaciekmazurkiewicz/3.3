# Zasady projektu

1. Wszystkie teksty widoczne dla użytkownika (nagłówki, przyciski, etykiety, komunikaty błędów) pisz wyłącznie po polsku.
2. Wszystkie nazwy w kodzie (pliki, zmienne, funkcje, ścieżki API, atrybuty `data-*`) pisz po angielsku.
3. Nie dodawaj żadnych zewnętrznych zależności (`npm install`) — używaj wyłącznie wbudowanych modułów Node.js oraz czystego HTML, CSS i ES Modules.
4. Na frontendzie nie używaj `innerHTML` ani `outerHTML` — buduj DOM przez `document.createElement` oraz `textContent`.
5. Wszystko utrzymuj jako jedną aplikację w `public/index.html` (bez nowych stron `.html`), wykorzystując spójne style z `public/styles.css`.
6. Operacje na pliku `data/catalog.json` (UTF-8) wykonuj wyłącznie przez funkcje w `src/catalogStore.js`, a `server.mjs` ma jedynie obsługiwać HTTP i delegować do magazynu danych.
7. Odpowiedzi API muszą zwracać JSON z odpowiednim kodem statusu HTTP, a błędy zawsze w formacie `{ "error": "Komunikat po polsku" }`.
8. Zadbaj o poprawną nawigację między ekranami i obsługę stanu, gdy wybrana pozycja nie istnieje.
9. Dla każdej nowej funkcji i endpointu dodaj testy w `test/catalog.test.js` i uruchom `node --test` przed zakończeniem pracy.
