# Toisen nahoissa

Suomenkielinen 3D-elämäpeli selaimessa: vähän kuin Sims, mutta olet ihmisen sisällä. Valitset silmäparin ja katsot syksyistä Koivurantaa sen ihmisen päästä. Voit milloin tahansa siirtyä toisen nahkoihin, ja edellinen jatkaa omaa päiväänsä ilman sinua.

Ikä, sukupuoli ja asema vaikuttavat siihen, mitä voit tehdä, mihin on varaa, mitä huomaat ja mitä muut sinulle sanovat. Lapsi keinuu ja näkee lohikäärmeen, junankuljettaja ajaa junaa, toimitusjohtaja tekee päätöksiä, joiden seuraukset voi käydä katsomassa toisten nahoista, ja koditon kerää pulloja.

## Pelaaminen

**[Pelaa selaimessa](https://samppafin.github.io/Toisen-Nahoissa/)**

Peli ei tarvitse asennusta eikä käännösvaihetta. Se on tavallinen verkkosivu, joka hakee three.js-kirjaston ja fontit verkosta.

```
python3 -m http.server 8000
```

Avaa sitten http://localhost:8000. Jokainen push `main`-haaraan julkaisee pelin GitHub Pagesiin.

| Näppäin | Toiminto |
| --- | --- |
| WASD tai nuolet, Shift | Kävele, juokse |
| Hiiri | Katsele |
| E, 1–6 | Tee |
| X | Siirry edessä olevan ihmisen nahkoihin |
| Q | Vaihda ihmistä |
| F | Anna elämän viedä |
| C | Oma elämä: unelma ja päivän kulku |
| Välilyönti | Hyppää |
| P, M | Tauko, ääni |

Puhelimella vasen peukalo kävelee ja oikea katselee. Peli tallentuu selaimeen.

## Tiedostot

- `index.html`, `css/peli.css`: sivu ja ulkoasu
- `js/data.js`: ihmiset, ammatit, repliikit, teot ja tapahtumat
- `js/world.js`: kaupunki, juna, valo ja sää
- `js/people.js`: vartalot, päivärytmit ja liikkuminen
- `js/mini.js`: äänet ja pienoispelit
- `js/game.js`: pelin kulku, ohjaus ja tallennus

Kaupunki ja ihmiset ovat keksittyjä.
