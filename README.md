# Julegave: Vi skal til England

En statisk side i ren HTML, CSS og JavaScript. Ingen installation og intet build-step.

## Ret navn og frist

Åbn `script.js`. Øverst står:

```js
const TEKST = {
  navn: "Theo",
  frist: "1. februar 2027",
};
```

Skift teksten mellem anførselstegnene. Navnet og fristen opdateres alle steder på siden, også i introen. Intro-linjerne står lige nedenunder. Al øvrig tekst står i `index.html`.

## Se siden lokalt

Kør dette i projektmappen, og åbn <http://localhost:8000>:

```
python -m http.server
```

## Udgiv på GitHub Pages

1. Opret et repository på GitHub, og læg de fire filer i roden på branchen `main`.
2. Gå til **Settings → Pages**.
3. Vælg **Deploy from a branch** under *Source*, og vælg derefter **main** og **/ (root)**. Tryk **Save**.
4. Vent et par minutter. Siden ligger nu på `https://BRUGERNAVN.github.io/REPOSITORY/`. Det er den adresse, QR-koden skal pege på.

Med en gratis GitHub-konto skal repositoryet være offentligt, for at Pages virker. Siden kan ses af alle, der har adressen.

## Før du printer QR-koden

- Tjek, at navn og frist er rettet, også på den udgivne side.
- Scan koden med en iPhone, og kør hele forløbet igennem.
- Motorlyden starter først, når han trykker på startskærmen, og kan slås fra med knappen nederst. Står telefonen på lydløs, spiller iPhone ingen lyd, men resten virker som normalt.
- Siden er skjult for Google og andre søgemaskiner, men alle med adressen kan stadig åbne den.
- Vises introen slet ikke, er **Reducer bevægelse** slået til under *Indstillinger → Tilgængelighed → Bevægelse*. Så går siden direkte til indholdet.
