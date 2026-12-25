# Toisen nahoissa

*In English: "In Someone Else's Skin", a first-person life sim in the browser. Auf Deutsch: "In fremder Haut", eine Lebenssimulation im Browser. The game runs in Finnish, English and German; pick the language in the top corner of the menu.*

3D-elämäpeli selaimessa suomeksi, englanniksi ja saksaksi: vähän kuin Sims, mutta olet ihmisen sisällä. Valitset silmäparin ja katsot Koivurantaa sen ihmisen päästä. Voit milloin tahansa siirtyä toisen nahkoihin, ja edellinen jatkaa omaa päiväänsä ilman sinua.

Ikä, sukupuoli ja asema vaikuttavat siihen, mitä voit tehdä, mihin on varaa, mitä huomaat ja mitä muut sinulle sanovat. Lapsi keinuu ja näkee lohikäärmeen, junankuljettaja ajaa junaa, toimitusjohtaja tekee päätöksiä, joiden seuraukset voi käydä katsomassa toisten nahoista, ja koditon kerää pulloja. Nahkoja on muillakin: Nappi-koira haistaa, mitä ihmiset jättävät sanomatta, ja yksivuotias Toivo opettelee kävelemään.

Vuodenajat vaihtuvat kolmen päivän välein, ja jokaisen viimeisenä päivänä juhlitaan: sadonkorjuuta, joulua, vappua ja juhannusta. Talvella järvi jäätyy ja jäällä luistellaan, keväällä istutetaan kukkia ja kesällä uidaan. Vuodenajan voi vaihtaa myös valikosta. Uusi kaupunki alkaa siitä vuodenajasta, joka on oikeastikin.

Jokaisella on oma käsityksensä jokaisesta, eikä se ole sama molempiin suuntiin. Yksi pitää huumorista, toinen hiljaisuudesta, eikä kukaan sano ääneen, kun jokin menee pieleen. Keskustelun jälkeen voit hypätä toisen päähän ja kuulla saman hetken sieltä. Sen jälkeen tiedät, miten hänelle kannattaa puhua. Ystävän voi pyytää mukaan kävelylle tai kylään, salaisuuden voi pitää tai kertoa eteenpäin (kaupunki puhuu siitä sitten), ja aikuiset voivat käydä treffeillä ja muuttaa yhteen.

Työvuorot tehdään omin käsin. Taksia ajetaan kaupungin kaduilla, ja takapenkin tunnelman näkee peilistä. Hoitajalla on neljä potilasta ja kaksi kättä, opettaja rauhoittaa luokan katseellaan ja palaverissa on pysyttävä hereillä, koska kohta joku kysyy. Vuoron jälkeen näkee, mitä muut kaupungissa saivat samasta tunnista. Taksin kyytiin pääsee myös takapenkille.

Asema ei ole pysyvä. Vuokra maksetaan joka kolmas päivä. Jos rahat eivät riitä, voi pyytää lainaa ystävältä, ottaa pikavipin, hakea tukea tai jättää kirjeen avaamatta. Kolmas kirje on häätö. Kolme väliin jäänyttä vuoroa vie työn, kolme hyvää tuo ylennyksen, ja uuteen työhön pääsee haastattelun kautta. Lotto voi tehdä kassasta rikkaan ja yksi puhelu rikkaasta tavallisen. Kun asema vaihtuu, vaihtuu myös se, mitä muut sinussa näkevät. Häätölistan ja säästölistan allekirjoittaa toimitusjohtaja, ja hänenkin nahkoihinsa pääsee.

Viisi tarinaa kulkee ihmiseltä toiselle. Jokainen askel kuuluu eri nahkoihin, joten kukaan kaupungissa ei tiedä koko tarinaa. Vain sinä tiedät.

Kodin voi sisustaa majasta flyygeliin sen mukaan, mihin on varaa. Voit myös antaa viiden vuoden kulua: lapset kasvavat, työpaikat vaihtuvat, joku lähtee ja uusi ekaluokkalainen aloittaa koulun. Se, kenen unelmat ovat täyttyneet, vaikuttaa siihen, mitä kenestäkin tulee.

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
| V | Ihmiset: kuka on mielessä, ja mitä tiedät heistä |
| R tai rahasumma | Raha: vuokra, velat, palkka ja mihin ne riittävät |
| B | Sisusta kotia (kun olet kotona), R kääntää esinettä |
| Välilyönti | Hyppää |
| P, M | Tauko, ääni |
| L | Lopeta työvuoro |

Taksissa W on kaasu, S jarru ja pakki, A ja D ohjaavat, välilyönti on käsijarru ja H töötti. Palaverissa välilyönti räpäyttää silmiä.

Puhelimella vasen peukalo kävelee ja ajaa, oikea katselee. Peli tallentuu selaimeen.

Peli alkaa selaimen kielellä, jos se on suomi, englanti tai saksa, ja muuten englanniksi. Kielen voi vaihtaa valikon yläkulmasta kesken pelin, ja tallennus säilyy. Suora linkki tietyn kieliseen peliin: `?lang=fi`, `?lang=en` tai `?lang=de`.

## Tiedostot

- `index.html`, `css/peli.css`: sivu ja ulkoasu
- `js/kieli.js`: kielen valinta ja tekstien kääntäminen
- `js/kieli-en.js`, `js/kieli-de.js`: englannin- ja saksankieliset tekstit
- `js/data.js`: ihmiset, ammatit, repliikit, teot ja tapahtumat
- `js/world.js`: kaupunki, juna, valo ja sää
- `js/people.js`: vartalot, päivärytmit ja liikkuminen
- `js/mini.js`: äänet ja pienoispelit
- `js/koti.js`: esineet ja sisustaminen
- `js/vuodet.js`: vuosien kuluminen ja ihmisten tulevaisuudet
- `js/vuosi.js`: vuodenajat, juhlat, jää, uinti ja kausien tekemiset
- `js/muut.js`: koira, vauva, taksinkuljettaja ja vanhempi kotona
- `js/tarinat.js`: tarinat, jotka etenevät ihmistä vaihtamalla, ja torikeikka
- `js/suhteet.js`: keskustelut, tunteet, seura, salaisuudet ja treffit
- `js/tyot.js`: työvuorot, ajettava taksi ja reitinhaku
- `js/raha.js`: vuokra, velat, työn menetys, haastattelut, lotto ja aseman vaihtuminen
- `js/game.js`: pelin kulku, ohjaus ja tallennus

## Käännökset

Koodin tekstit ovat suomeksi, ja `fi('Hyppää')` hakee niille käännöksen. Jos käännös puuttuu, peli näyttää suomenkielisen tekstin.

- Muuttujat menevät käännökseen numeroina: ``fi`Tänään on ${x}.` `` etsii avaimen `Tänään on {0}.`
- Jos sama suomen sana kääntyy eri paikoissa eri tavoin, avaimeen lisätään tarkenne: `fi('vauva', 'näkö')` etsii ensin avaimen `vauva¦näkö`.
- Jos muutat suomenkielistä tekstiä koodissa, muuta sama avain myös `kieli-en.js`- ja `kieli-de.js`-tiedostoissa.
- Tallennus on aina suomeksi, joten kielen voi vaihtaa kesken pelin.

Kaupunki ja ihmiset ovat keksittyjä.
