# GŁĘBIE 2.2 — Idle Dungeon

Samodzielna gra przeglądarkowa w jednym pliku: `index.html`. Otwórz podwójnym kliknięciem w Chrome / Edge / Firefox — działa offline.

## Nowości 2.2

- **Losowanie bohaterów** — zamiast kupować konkretną postać, losujesz bohatera za złoto. Szanse: Wojownik 40%, Łucznik 30%, Mag 20%, Kapłan 10%. Cena rośnie z każdym losowaniem (250 🪙 × 1,18). **Duplikaty są dozwolone** — każda kopia to osobna postać z własnym poziomem, ekwipunkiem i ładowaniem umiejętności.
- **Pokarm i poziomy bohaterów** — pokarm 🍖 wypada z wrogów (częściej z elit i bossów) albo kupuje się go za złoto. Karmienie podnosi poziom wybranej kopii; koszt rośnie wykładniczo. Dawniej poziomy kupowano bezpośrednio za złoto.
- **Mikstury** — 6 mikstur z efektami czasowymi: ×2 obrażenia (60 s), ×2 złoto (60 s), +15% szczęścia (90 s), +50% prędkości ataku (60 s), podwójna regeneracja i natychmiastowe 50% HP (45 s), -30% otrzymywanych obrażeń (60 s). Wypadają z wrogów lub kupuje się je w nowej zakładce; szybkie użycie jest na arenie. Efekty liczą się tylko podczas działania gry.
- **Drzewko ulepszeń** — 20 węzłów w czterech ścieżkach (Ostrze, Twierdza, Skarb, Rzemiosło) z podświetlanymi połączeniami. Zakup w dowolnej kolejności.

## Mechaniki 2.1

- **Umiejętności bohaterów** — każdy z czterech typów bohaterów ładuje własną umiejętność i aktywuje ją klawiszem `Z` / `X` / `C` / `V` (lub przyciskiem na arenie): tarcza wojownika, grad strzał, meteor, uzdrowienie drużyny. Można włączyć auto-cast.
- **Runy** — zakładka z 6 gniazdami odblokowywanymi na piętrach 1, 5, 10, 20, 30, 50. Runy wypadają z elit i bossów, dają stałe bonusy. Można je wkładać, wyjmować, przekuwać i sprzedawać.
- **Kombo zabójstw** — każdy kill zwiększa mnożnik złota i szansy na łup. Kombo wygasa po 6 sekundach bez zabicia i po klęsce.
- **Przyspieszenie czasu** — 1× / 2× / 4× / 8×, odblokowywane na piętrach 1 / 5 / 15 / 40.
- **Świątynia dusz** — 7 węzłów kupowanych za dusze. Wydane dusze nie liczą się już do pasywnego bonusu.

## Mechaniki z 2.0

- **Kuźnia** — 18 przepisów, 8 surowców, losowa rzadkość i jakość, doskonalenie sprzętu do +10.
- **Efekty broni** — ogień, krwawienie, trucizna, krytyk, łańcuch, leczenie, wampiryzm, ogłuszenie, mróz, spowolnienie, odbicie, wykończenie, furia, złoto.
- **6 bossów i elity**, **32 osiągnięcia**, **13 zleceń** (w tym losowania, duplikaty, pokarm i mikstury), odrodzenie za dusze i przebudzenie za esencje.
- Progres offline do 8 godzin, zapis w `localStorage` i kopia zapisu.

## Sterowanie

`SPACJA` — uderzenie · `F` — furia · `Z` `X` `C` `V` — umiejętności · `1`–`9`, `0` — zakładki.

Stare zapisy (v1–v3) są automatycznie migrowane do nowego formatu (v4): dawni bohaterowie stają się pierwszymi kopiami, a ich poziomy i ekwipunek zostają zachowane.
