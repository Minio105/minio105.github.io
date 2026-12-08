# Centrum gier

Launcher 35 gier przeglądarkowych. Wszystko działa offline — bez internetu, bez instalacji i bez serwera. Wystarczy otworzyć `index.html`.

## Struktura

```
centrum-gier/
├── index.html          # centrum gier – karty wszystkich gier
├── README.md
├── .gitignore
└── games/
    ├── css/            # wspólny arkusz stylów (Epoka Konfliktów)
    ├── js/             # wspólne dane i silnik (Epoka Konfliktów)
    ├── skrzynki/       # Case Opener
    ├── szachy/
    ├── mosty/
    ├── pustka/
    ├── czolgi-ww2/     # Front 1943
    ├── podziemia/      # GŁĘBIE
    ├── wojna-swiatow/  # Wojna Świata
    └── *.html          # pozostałe gry w jednym pliku
```

Gry z własnymi plikami mają swój folder. Gry jednopojedyncze są samodzielnymi plikami HTML. Karty ułożone są od największych gier do najmniejszych.

## Uruchamianie

Otwórz `index.html` w Chrome, Edge lub Firefox. Kliknij kartę gry albo użyj klawiszy `1`–`9` oraz `A`–`Z`. Powrót do menu: przycisk „← MENU" w grze lub wstecz w przeglądarce.

## Wrzucenie na GitHub

Repozytorium ma 96 plików i ok. 6,9 MB, więc mieści się w limicie wgrywania przez stronę GitHub (100 plików / 100 MB). Nie wgrywaj całego folderu nadrzędnego — tam jest projekt Minecrafta z cache Gradle (77 MB, 645 plików).

Najpewniej przez Git CLI w folderze `centrum-gier`:

```bash
git init
git add .
git commit -m "Centrum gier"
git branch -M main
git remote add origin https://github.com/TWÓJ_LOGIN/TWOJE_REPO.git
git push -u origin main
```

Jeśli repozytorium już istnieje, pomiń `git init` i `remote add`.

## Uwagi

- `neon-heat.html` (Neon Heat) usunięty na życzenie.
- Karty **Night Shift: The Forgotten** i **Klockowego Świata** zostały usunięte, bo ich pliki nie istnieją w źródłowym folderze.
- `mity-i-stal/` (projekt Minecrafta), `mapy3d/`, `tools/`, `data/` i `gra/` pozostały w folderze nadrzędnym i nie są częścią centrum gier.
