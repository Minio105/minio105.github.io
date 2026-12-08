# FRONT 1943 v2 — Czołgi i Skrzydła

Duża, drużynowa bitwa 3D z czasów II wojny światowej w przeglądarce.
Ty i **niebiescy sojusznicy** walczycie z **czerwonymi AI**. W menu wybierasz tryb,
pogodę i pojazd; w trakcie bitwy możesz zmienić maszynę klawiszem `TAB`.

## Uruchomienie

Otwórz `index.html` w Chrome / Edge / Firefox. Działa offline, bez serwera i instalacji.

## Nowości w wersji 2

- **Dwa tryby:** PRZEŁAMANIE FRONTU (punkty A/B/C, wyciek biletów wroga) i BITWA ZNISZCZENIA (limit zabić).
- **Pogoda i pora dnia:** dzień, zmrok, noc (gwiazdy), mgła — każda z innym oświetleniem, mgłą i niebem.
- **Uszkodzenia modułów:** gąsienice, wieża, silnik, sterowanie. Uszkodzenia spowalniają i ograniczają obrót; silnik może się zapalić.
- **Amunicja:** czołgi przełączają AP (przebicie) i HE (odłamki); samoloty mają karabiny, rakiety i bomby.
- **Dym i naprawa:** `G` stawia zasłonę dymną (AI traci cel), `R` przywraca HP i moduły (z cooldownem).
- **Taktyczne AI:** flanking, odwrót przy niskim HP, dym, celowanie z wyprzedzeniem, walka o punkty, uniki w powietrzu.
- **Grafika:** cienie pojazdów i drzew, ślady gąsienic, gładki teren z value-noise, wirujące śmigła,
  iskry, pył, dym, fale uderzeniowe, odłamki, linie prędkości i kokpit z przyrządami.
- **Podgląd 3D w hangarze:** wybrany pojazd obraca się na żywo.
- **Progresja:** XP, rangi, odblokowania (Tiger, Mustang, Stuka, IS-2, Fw 190), medale i rekordy w `localStorage`.
- **Radio dowódcy:** komunikaty o punktach, amunicji, uszkodzeniach i powrocie na front.

## Sterowanie

| Klawisz | Czołg | Samolot |
| --- | --- | --- |
| `W` / `S` | jazda przód / tył | lot w dół / w górę |
| `A` / `D` | skręt kadłuba | bank i skręt |
| `MYSZ` | obrót wieży i lufy | — |
| `LEWY PRZYCISK` / `SPACJA` | strzał | karabiny |
| `1` / `2` | AP / HE | karabiny / rakiety |
| `G` | zasłona dymna | — |
| `R` | naprawa polowa | naprawa polowa |
| `E` | gaśnica (jeśli płonie) | gaśnica |
| `B` | — | bomby |
| `SHIFT` / `CTRL` | przyspieszenie / hamowanie | boost / gaz |
| `V` | kamera: za pojazdem / kokpit / góra | to samo |
| `TAB` | zmiana pojazdu | to samo |
| `Q` | wspomaganie celu ON/OFF | wspomaganie celu ON/OFF |
| `P` / `M` | pauza / dźwięk | pauza / dźwięk |

## Pojazdy (9)

**Czołgi:** T-34/76 (model z prawdziwego Blendera), M4 Sherman, Tiger I (400 XP), IS-2 (1400 XP).
**Samoloty:** Spitfire Mk IX, Bf 109 G, P-51 Mustang (250 XP), Ju 87 Stuka (650 XP), Fw 190 A-8 (1000 XP).

Pancerz działa najlepiej od przodu, słabiej z boku i tyłu. Pociski AP mają trajektorię i przebicie,
HE wybucha promieniem. Bomby i rakiety są najgroźniejsze dla czołgów.

## Celownik i wspomaganie celowania

- **Dynamiczny celownik** rozchyla się przy ruchu i przeładowaniu, zmienia kolor po wykryciu celu.
- Ramka na celu pokazuje **nazwę pojazdu, odległość i szansę przebicia** (`AP PRZEBICIE 100%`,
  `RYKOSZET`) wyliczaną z aktualnego pancerza, kąta i amunicji.
- Dla czołgów rysowana jest **linia trajektorii** z punktem upadku oraz **kropka korekty opadania**
  pocisku — wieża i lufa automatycznie kompensują odległość.
- **Miękkie wspomaganie** przyciąga wieżę/działo (lub nos samolotu) do celu znajdującego się
  w pobliżu celownika; nie blokuje sterowania, można je wyłączyć klawiszem `Q`.
- Dla samolotów komunikat `CEL W OŚI — PAL` pojawia się, gdy cel jest w linii karabinów.
- Trafienie zmienia kolor celownika: zielony/pomarańczowy = przebicie, biały = rykoszet.

Włączone domyślnie; stan wspomagania wyświetla się przy celowniku.

## Realistyczne zniszczenia

Pociski nie odejmują „sztywnego HP” — przechodzą przez fizykę pancerza:

- **Płyty pancerne w mm:** każdy czołg ma osobne grubości kadłuba (przód/bok/tył/góra) i wieży
  (np. Tiger: 100/80/80/40 i 120 mm z przodu wieży; T-34: 45/45/40/20).
- **Kąt uderzenia:** efektywna grubość rośnie przy trafieniu pod kątem (`grubość / cos`);
  pociski AP przy dużym kącie mogą się **rykoszetować**, zostawiając tylko iskrę.
- **Przebicie zależy od dystansu:** przebicie działa maleje wraz z odległością, a kaliber
  większy od grubości płyty częściowo „normalizuje” trafienie.
- **Odpryski:** nawet bez przebicia pancerz odrywa odpryski, które ranią załogę.
- **Trafienia wewnętrzne:** po przebiciu wylosowany jest moduł — magazyn amunicji, paliwo,
  silnik, gąsienice, wieża albo załoga. Trafienie w magazyn może wywołać **katastrofę**:
  odstrzeloną wieżę, wtórne wybuchy i pożar wraka.
- **Pożary:** uszkodzenie układu paliwowego powoduje ogień, który niszczy jednostkę w czasie;
  gasi go gaśnica (`E`), a naprawa (`R`) zmniejsza intensywność.
- **Załoga:** pięć osób z osobnym stanem zdrowia. Utrata większości załogi wyłącza pojazd z walki
  i spowalnia przeładowanie.
- **Ślady zniszczeń:** na pojazdach pozostają dziury przebić i ślady rykoszetów, wokół wybuchów
  powstają kratery, a drzewa, ruiny i baryłki ulegają zniszczeniu (baryłki wybuchają wtórnie).
- **Wraki:** zniszczone pojazdy zostają na polu bitwy — osmalone, płonące, z odstrzeloną wieżą.

HUD pokazuje grubość przedniego pancerza, liczbę żywych członków załogi, stan magazynu
i paliwa oraz ostrzeżenie o pożarze. Ekran podsumowania liczy trafienia, przebicia i trafienia krytyczne.

## Grafika i Blender

Silnik 3D to własny rasteryzator na `canvas 2D` (perspektywa, clipping, painter's algorithm).
Na tym PC Blender nie jest zainstalowany, dlatego T-34 korzysta z modelu wyeksportowanego
wcześniej w Blenderze (`models_blender.js`), a reszta modeli jest procedurallyjna (`models.js`).
Skrypt `tools/blender/generate_ww2.py` wygeneruje pełne modele `.glb` + `_game.js` + tekstury,
jeśli Blender zostanie doinstalowany:

```cmd
blender --background --python tools\blender\generate_ww2.py -- --kind all
```

## Pliki

- `index.html`, `styles.css` — menu, HUD, dialogi
- `engine.js` — matematyka 3D, kamera, pogoda, teren, cienie, cząstki, efekty ekranowe
- `models.js` / `models_blender.js` — 9 pojazdów i katalog statystyk
- `preview.js` — obracany podgląd 3D w hangarze
- `game.js` — rozgrywka, tryby, cele, AI, systemy uszkodzeń, progresja, dźwięk
- `tools/blender/generate_ww2.py` — opcjonalny generator modeli w Blenderze
