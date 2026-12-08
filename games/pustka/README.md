# PUSTKA 3.0

Mroczna platformówka 2D inspirowana Hollow Knight, napisana w czystym HTML5 + Canvas. Grafika, animacje, efekty i muzyka są generowane proceduralnie — bez plików zewnętrznych i bez serwera.

## Uruchomienie

Otwórz `index.html` w nowoczesnej przeglądarce (Chrome, Edge, Firefox).

## Sterowanie

| Klawisz | Akcja |
|---|---|
| `A` / `D` lub strzałki | Ruch |
| `Spacja` / `W` / `↑` | Skok, **podwójny skok od startu**, odbicie od ściany |
| `J` lub `Z` | Atak pazurem — kombo 3 uderzeń |
| `Spacja` + `J` | **Atak w górę** (podrzuca wroga, sam też lekko wznosisz się) |
| Przytrzymaj `J` i puść | Ciężki cios (przebija pancerz, ogłusza) |
| `S` + `J` w powietrzu | Pogo — uderzenie w dół z odbiciem od wroga |
| `K` lub `X` | Zaklęcie; `K` + `S` w powietrzu = Sztuka Pustki |
| `L` / `C` / `Shift` | **Unik od startu**; przerywa atak, czyści zmęczenie i otwiera **kontrę ×2** |
| `S` lub `↓` | Leczenie za 33 duszy |
| `E` | Interakcja |
| `Tab` lub `I` | Ekwipunek, zadania i osiągnięcia |
| `M` | Pełnoekranowa mapa |
| `Esc` | Pauza / ustawienia |

Podpowiedzi na ekranie automatycznie zmieniają się na przyciski pada po jego użyciu.

## Obsługa pada

Standardowy układ Xbox/PlayStation:

| Przycisk | Akcja |
|---|---|
| Lewy drążek / krzyżyk | Ruch (analogowy) |
| A / Cross | Skok, OK w menu, dialogi |
| B / Circle | Atak, wstecz w menu |
| X / Square | Zaklęcie |
| Y / Triangle | Interakcja |
| LB / L1 lub LT | Leczenie |
| RB / R1 lub RT | Unik |
| Select / Back | Ekwipunek |
| Start / Options | Pauza |

## Nowości w 3.0

**Dłuższa kampania**
- 12 lokacji: doszły **Głębokie Gniazdo**, **Wieża Strażników**, **Ruiny Królestwa** i **Korona Pustki**.
- 10 bosów: doszli **Matka Miętu**, **Wielki Strażnik**, **Prastary Strażnik** i finałowy **Pusta Korona**.
- 3 zakończenia: zwykłe, prawdziwe (Radiance) i ostateczne (Pusta Korona).
- Pazur do poziomu IV, zaklęcie do poziomu III, 13 amuletów, 12 pamiątek, dodatkowe sloty i maski.
- Strefa z falami wrogów w Koronie Pustki — wyjście pozostaje zamknięte do oczyszczenia areny.
- Nowi przeciwnicy: pająk skoczek, pszczoła nurkująca, opancerzony strażnik.

**Lepsza walka**
- **Nie opłaca się nawalać**: 4 szybkie ataki z rzędu wyczerpują postać (1 s bez ataku), a każdy kolejny cios w serii słabszy i wolniejszy. Unik natychmiast czyści zmęczenie.
- **Kontra**: uniknięcie ciosu w ostatniej chwili albo zwykły unik daje 3–4 s okna, w którym ataki zadają **podwójne obrażenia** (i dodatkowe 14 duszy przy doskonałym uniku).
- Wróg w windupie ma pancerz — zwykłe uderzenie odbija się i sam dostajesz kontrę. Ciężki cios, pogo, atak w górę lub kontra przebijają ten pancerz.
- Unik i podwójny skok dostępne od pierwszej chwili; Strażnik Mchu daje teraz poziom II pazura, a Sentynel dodatkowy slot amuletu. Kryształowy unik działa przytrzymaniem L na ziemi i puszczeniem — zwykłe naciśnięcie L zawsze wykonuje szybki unik.
- 3-stopniowe kombo z rosnącymi obrażeniami i zasięgiem, licznik serii.
- Ciężki cios ładowany przytrzymaniem ataku: duże obrażenia, odrzucenie, przebicie pancerza.
- Pogo — atak w dół, który odbija cię od wroga i pozwala chainować skoki.
- Ogłuszanie: pasek stunu wrogów i bossów, ogłuszony wróg otrzymuje 1,5× obrażeń.
- Doskonały unik — przyjęcie ciosu w momencie uniku daje duszę, spowolnienie i efekt.
- Trzy poziomy trudności w ustawieniach (skalowanie HP i obrażeń wrogów).
- Hitstop, drgania ekranu, pierścienie uderzeń, fizyka płaszcza i squash & stretch.

**Nowości w 4.0**
- **Boss Rush** z menu tytułowego: 10 bosów pod rząd z pełnym ekwipunkiem, pomiar czasu i zapis najlepszego wyniku.
- **Pełnoekranowa mapa** (`M`) ze wszystkimi 12 lokacjami, oznaczeniami bosów, ławek i nieodkrytych obszarów.
- **Zadania**: Łowca pajęków (10 pająków), Pamiątki krainy (6 pamiątek), Cień przeszłości (pokonanie własnego cienia) — z nagrodami.
- **7 osiągnięć** (pierwszy boss, boss bez obrażeń, kombo 20, 1000 geo, wszystkie pamiątki, wszyscy bossowie, Boss Rush).
- **Elitarni wrogowie** — złociste, szybsze i bardziej wytrzymałe wersje pająków, skaczące i trudniejsze.
- **Dynamiczne oświetlenie** — pulsujące źródła światła w lokacjach i poświata duszy wokół postaci.
- Nagroda za pokonanie bossa bez otrzymania obrażeń (+100 geo) oraz licznik czasu Boss Rush w HUD.

**Pozostałe**
- Proceduralna muzyka ambientowa dopasowana do 12 motywów lokacji: melodia, harmonia, bas i perkusja, które przyspieszają w walce z bossem lub podczas fali wrogów.
- Rozbudowane, warstwowe SFX z pozycjonowaniem stereo: kroki, lądowanie, szuranie po ścianie, menu, śmierć wrogów, kombo, ogłuszenie, zmiana fazy bossa, dźwięki zaklęć, monet i pułapek. Dźwięk uruchamia się przy pierwszym klawiszu, kliknięciu lub naciśnięciu pada; w ustawieniach jest przycisk „Sprawdź dźwięk”.
- Ustawienia: głośność, drgania, cząstki, muzyka, trudność.
- Mapa 12 lokacji z oznaczeniami bosów, ławek i nieodkrytych obszarów.
- Zapis w `localStorage`, cień z geo po śmierci, sklep Grzybniaka.
- Twarde granice każdej lokacji — postać i wrogowie nie mogą wyjść poza mapę; wpadnięcie w przepaść kosztuje 1 maskę i bezpiecznie przenosi do ostatniej ławki.

## Pliki

- `index.html` — struktura i nakładki UI
- `style.css` — styl interfejsu
- `game.js` — silnik, fizyka, 12 poziomów, 10 bosów, walka, render, audio i UI
