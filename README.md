# Katalog książek na trzech ekranach i plik reguł (`AGENTS.md`)

Aplikacja webowa katalogu książek w Node.js (v22+, zero zewnętrznych zależności, czysty HTML/CSS/ES Modules) z trzema ekranami:
1. **Lista pozycji** (`#/`) — przegląd pozycji w katalogu oraz przycisk zdarzenia **`Policz`** (blok *„Własną ręką: zdarzenie”*).
2. **Szczegóły pozycji** (`#/items/:id`) — pełny widok wybranej pozycji wraz z obsługą błędnego lub nieistniejącego ID.
3. **Formularz dodawania** (`#/add`) — dodawanie nowej pozycji z walidacją po stronie klienta i serwera (`POST /api/items`), zapisem UTF-8 do `data/catalog.json` i przekierowaniem do szczegółów dodanej książki.

## Uruchomienie i testy

```bash
node server.mjs
```

Aplikacja uruchamia się pod adresem `http://localhost:3000`.

Uruchomienie testów automatycznych (`node:test`):

```bash
node --test
```

## Przebieg budowy i przegląd zmian

Każdy etap prac był przeglądany przed zatwierdzeniem w repozytorium:

1. **Ekran 1 (lista)** — ręczne przygotowanie serwera HTTP (`server.mjs`), magazynu danych (`src/catalogStore.js`), widoku listy i testów bazowych.
2. **Początkowy plik `AGENTS.md`** — spisanie 9 reguł projektu wynikających z powtarzanych wymagań (język polski w UI, angielskie nazwy w kodzie, brak zewnętrznych zależności, zakaz `innerHTML`/`outerHTML`, jedna aplikacja w `public/index.html`, zapis JSON w `src/catalogStore.js`, format błędów API, nawigacja oraz testy `node --test`).
3. **Ekran 2 (szczegóły) w świeżej sesji** — uruchomiony w nowej rozmowie podagenta bez powtarzania choćby jednej zasady z `AGENTS.md`; wszystkie zmiany przejrzane przed commitem.
4. **Doprecyzowanie `AGENTS.md` (osobny commit)** — przed budową formularza dodawania poprawiono reguły 6–9 (jawna walidacja 6 pól i status `400`, synchronizacja `.main-nav` z `data-view`, izolacja testów zapisujących dane przez `mkdtemp` + `dataPath`).
5. **Ekran 3 (formularz dodawania) w świeżej sesji** — uruchomiony w nowej rozmowie podagenta bez powtarzania zasad; kod przejrzany i zweryfikowany testami przed commitem.
6. **Własną ręką: zdarzenie (`Policz`)** — dodanie modułu `public/catalogSummary.js`, przycisku `Policz` w nagłówku listy, obsługi zdarzenia `click` wyświetlającej podsumowanie katalogu (liczba pozycji, łączna liczba stron, średnia liczba stron, liczba kategorii) oraz testów jednostkowych.

## Wyniki sprawdzenia reguł `AGENTS.md` w świeżych sesjach

| Etap sprawdzenia | Liczba złamanych reguł | Komentarz z przeglądu zmian |
|---|---:|---|
| Pierwsze sprawdzenie świeżą sesją (ekran 2 — szczegóły) | **0** (na 9 reguł) | Świeża sesja zastosowała wszystkie 9 reguł (polskie teksty, angielskie identyfikatory, brak `innerHTML`, routing hash, `getItemById`, JSON `{ error }`, testy). Przegląd ujawnił jednak 4 niedoprecyzowane reguły (nr 6–9) pod kątem operacji zapisu (`POST`) i izolacji testów — zostały one przepisane w osobnym commicie `AGENTS.md`. |
| Ostatnie sprawdzenie świeżą sesją (ekran 3 — formularz, po przepisaniu `AGENTS.md`) | **0** (na 9 reguł) | Po przepisaniu reguł świeża sesja poprawnie zsynchronizowała `.main-nav` (`data-view="add"`), dodała walidację wszystkich pól ze statusem `400` i odizolowała testy zapisujące dane przez `mkdtemp` + `dataPath` (bez modyfikacji `data/catalog.json`). |

## Plik z zasadami projektu w dokumentacji edytora

### Google Antigravity (używane narzędzie)

- **Nazwa pliku z zasadami projektu:** `AGENTS.md` lub `GEMINI.md` (opcjonalnie także reguły modułowe `*.md` w `.agents/rules/` wymagające nagłówka YAML `trigger`).
- **Gdzie musi leżeć:** w katalogu głównym workspace'u (projektu) albo w dowolnym katalogu nadrzędnym aż do katalogu głównego repozytorium (`<dir>/AGENTS.md`, `<dir>/GEMINI.md`, `<dir>/.agents/AGENTS.md`, `<dir>/.agents/GEMINI.md`, `<dir>/.agents/rules/*.md`; reguły globalne dodatkowo w `~/.gemini/` oraz `~/.gemini/config/`). Antigravity nie wczytuje reguł z podfolderów poniżej katalogu workspace'u.
- **Czy czyta `AGENTS.md`:** **Tak.** Dokumentacja wskazuje wprost, że `AGENTS.md` i `GEMINI.md` nie używają frontmattera YAML — są traktowane jako czysty Markdown i pozostają stale aktywne (`always_on`).
- **Link do dokumentacji:** https://antigravity.google/docs/rules (wersja Markdown: https://antigravity.google/docs/rules.md)
- **Data sprawdzenia:** `2026-12-10`

### Porównanie z drugim narzędziem: Visual Studio Code (GitHub Copilot)

- **Nazwa pliku i położenie w VS Code:** obok dedykowanego pliku `.github/copilot-instructions.md` (oraz modułowych `.github/instructions/**/*.instructions.md`), dokumentacja VS Code wymienia bezpośrednio **`AGENTS.md`** w katalogu głównym repozytorium (a dla harnessa Claude także `CLAUDE.md`), zaznaczając: *„AGENTS.md is a cross-agent format, not a Codex-only file.”*
- **Link do dokumentacji:** https://code.visualstudio.com/docs/copilot/customization/custom-instructions
- **Data sprawdzenia:** `2026-12-10`

### Wniosek: kategoria zamiast produktu

Plik jest ten sam — zarówno **Google Antigravity**, jak i **VS Code (GitHub Copilot)** czytają ten sam plik **`AGENTS.md`** w katalogu głównym repozytorium. To pokazuje, dlaczego warto uczyć się **kategorii** (*plik reguł / instrukcji projektu w repozytorium*), a nie nawyków jednego produktu: dobrze sformułowane, testowalne reguły w `AGENTS.md` działają w świeżych sesjach niezależnie od narzędzia, którego używa dana osoba w zespole.
