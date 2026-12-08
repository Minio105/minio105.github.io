# Wojna Świata — symulator (własna wersja)

Gra inspirowana mechaniką *Ages of Conflict: World War Simulator*, napisana od zera w HTML + JavaScript.
 Nie zawiera plików oryginalnej gry — działa samodzielnie w przeglądarce, bez instalacji i bez połączenia z internetem.

## Jak uruchomić

Otwórz `index.html` w dowolnej przeglądarce (Chrome, Edge, Firefox). Możesz też przeciągnąć plik na okno przeglądarki.

## Zasady

- Losowa mapa świata z 11–13 państwami; kontynenty są zawsze połączone mostami lądowymi, więc każdy cel jest osiągalny.
- Zaczynasz jako jedno z państw (niebieskie). Pozostałe są prowadzone przez AI.
- Co dzień państwa otrzymują **robociznę (M)** i **stal (S)**. Za nie rekrutujesz jednostki:
  - piechota — 10 M,
  - czołgi — 30 M + 20 S,
  - artyleria — 25 M + 25 S.
- Kliknij swoje państwo, a potem wrogie, wybierz liczbę wysyłanych jednostek i naciśnij **Zaatakuj**.
  Armia maszeruje lądem do celu; po dotarciu rozstrzyga się bitwa (czołgi i artyleria są silniejsze, obrońca ma przewagę 15%).
- Zdobycie stolicy oznacza przejęcie całego terytorium wroga i jego likwidację.
- **Wygrana:** podbij wszystkie państwa. **Porażka:** twoje państwo zostanie zlikwidowane.

## Sterowanie

| Element | Funkcja |
|---|---|
| ⏸ / 1× / 2× / 4× | pauza i prędkość gry |
| Normalny / Łatwy / Trudny | poziom AI (zmiana rozpoczyna nową grę) |
| Nowa gra | nowa losowa mapa |
| Zapisz / Wczytaj | zapis stanu w pamięci przeglądarki (localStorage) |
| 🔊 | dźwięk |
| Kliknięcie w klasyfikację | szybki wybór państwa jako celu |

## Co jest "lepsze" niż w oryginale

- edytowalny, jednoplikowy kod — łatwo dodać własne mechaniki,
- trzy typy jednostek z różnymi statystykami i kosztami,
- widoczna trasa ataku, animacje armii, eksplozje i komunikaty,
- dziennik działań, klasyfikacja i zapis/odczyt gry,
- zawsze osiągalny cel (połączenie kontynentów),
- trzy poziomy trudności i darmowe działanie offline.

## Rozwijanie

Wszystko jest w jednym pliku `index.html` (sekcja `<script>`). Stałe `COST`, `DIFF`, `NAMES`, `COLORS` na górze skryptu pozwalają szybko zmienić ekonomicę, trudność i wygląd państw.
