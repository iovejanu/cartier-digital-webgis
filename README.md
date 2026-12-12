# Portal Urban Interactiv — Analiză Trafic și Densitate Demografică (Pitești)

![Status](https://img.shields.io/badge/Status-Milestone%201%20Live-2ecc71)
![OpenLayers](https://img.shields.io/badge/Frontend-OpenLayers-1f6b75)
![CRS](https://img.shields.io/badge/CRS-EPSG%3A4326%20(WGS84)-3498db)
![CI/CD](https://img.shields.io/badge/Deploy-Posit%20Connect%20Cloud-447099)
![Data](https://img.shields.io/badge/Data-OpenStreetMap%20ODbL%201.0-7ebc6f)

> **Demo Live (Posit Connect Cloud):** `[ÎNLOCUIEȘTE_CU_URL_POSIT_CONNECT_CLOUD]`

## 1. Prezentare Generală și Scop GovTech

**Dashboard Urban** este un portal Web GIS static, deschis și interactiv, dedicat vizualizării indicatorilor urbani pentru zona de studiu **Pitești (Argeș, România)**. Proiectul ilustrează principiile **GovTech** și ale **transparenței decizionale**: datele spațiale publice, indicatorii calculați și logica de reprezentare cartografică sunt expuse deschis în browser, fără a necesita software GIS desktop sau autentificare.

### Funcționalități principale
* **Hartă tematică rutieră (`strazi.geojson`):** clasificarea dinamică a rețelei stradale în 3 clase de capacitate de trafic (`capacitate_trafic`).
* **Hartă Choropleth demografică (`cladiri.geojson`):** reprezentarea densității estimate a populației per amprentă de clădire (`nr_locuitori_estimat`) în 3 trepte de albastru.
* **Interactivitate (`ol.Overlay`):** pop-up HTML modern la click pe orice clădire sau stradă, cu inspecția atributelor calculate (`Estimare locuitori`, `Regim înălțime`, `Amprentă la sol`, `Capacitate trafic`, `Tip arteră`).
* **Contrast cartografic optimizat:** strat de bază OpenStreetMap cu opacitate 50% pentru evidențierea straturilor tematice vectoriale.

---

## 2. Arhitectura Sistemului și Fluxul CI/CD

Datele sunt stocate și prelucrate în backend (PostgreSQL/PostGIS și R), reproiectate în standardul global `EPSG:4326` și exportate ca fișiere GeoJSON statice, livrate automat în producție prin GitHub și Posit Connect Cloud:

```text
[PostgreSQL / PostGIS] ──► [R (sf, dplyr)] ──► [Export GeoJSON (EPSG:4326)]
                                                        │
                                                        ▼
[URL Public HTTPS] ◄── [Posit Connect Cloud (CI/CD)] ◄── [GitHub (main)]
```

### Structura proiectului (`Dashboard_Urban/`)

```text
Dashboard_Urban/
├── index.html          # Structura HTML, link-uri CDN OpenLayers și containerul pop-up
├── style.css           # Layout full-screen (100vw × 100vh) și stilizarea balonului pop-up
├── main.js             # Inițializarea hărții OpenLayers, style functions și evenimente click
├── strazi.geojson      # Rețeaua stradală augmentată cu capacitatea de trafic
├── cladiri.geojson     # Amprentele clădirilor augmentate cu indicatori demografici
├── pois.geojson        # Puncte de interes (pregătit pentru extinderea portalului)
├── .gitignore          # Excluderea fișierelor temporare, baze de date locale și secrete
└── README.md           # Documentația tehnică și dicționarul de date
```

---

## 3. Dicționar de Date și Metodologie

Toate straturile vectoriale sunt standardizate în sistemul de coordonate global **WGS84 (`EPSG:4326`)** pentru compatibilitate directă cu OpenLayers.

| Fișier | Tip Geometrie | Atribute Cheie | Metodologie & Stilizare Tematică |
| :--- | :--- | :--- | :--- |
| `strazi.geojson` | MultiLineString | `name`, `highway`, `capacitate_trafic` | Capacitate estimată (auto/oră) din clasa `highway`: `primary` = 2000, `secondary` = 1000, `tertiary` = 500, `residential`/`unclassified` = 200, altele = 50.<br>• **> 1000:** `#e74c3c` (roșu, 4px)<br>• **500 – 1000:** `#f39c12` (portocaliu, 3px)<br>• **< 500:** `#2ecc71` (verde, 2px) |
| `cladiri.geojson` | Polygon | `name`, `aria_sol_mp`, `regim_inaltime_sintetic`, `nr_locuitori_estimat` | Arie calculată geometric (`st_area`), regim sintetic de înălțime (1–4 etaje, seed reproductibil `42`), populație estimată: `round((aria_sol_mp * regim_inaltime_sintetic) / 30)`.<br>• **≤ 15 loc.:** albastru deschis (`0.7`)<br>• **16 – 50 loc.:** albastru mediu (`0.7`)<br>• **> 50 loc.:** albastru închis (`0.7`) |
| `pois.geojson` | Point | `name`, `amenity`, `healthcare`, `opening_hours` | Puncte de interes extrase din OpenStreetMap, pregătite pentru integrare și filtrare în etapele următoare. |

---

## 4. Rulare Locală

### Cerințe preliminare
* [Node.js](https://nodejs.org/) (pentru pornirea rapidă a serverului static cu `npx`, fără instalare de dependențe).
* Un browser modern (Chrome, Firefox, Edge).

### Pași de pornire
1. Clonează repository-ul local:
   ```bash
   git clone https://github.com/<USERNAME>/<NUME_REPO>.git
   cd <NUME_REPO>
   ```
2. Pornește serverul static local cu cache-ul dezactivat (`-c-1`):
   ```bash
   npx http-server -c-1
   ```
3. Deschide în browser adresa afișată în terminal (de obicei `http://127.0.0.1:8080`).

---

## 5. Publicare Continuă (CI/CD) pe Posit Connect Cloud

1. Conectează contul GitHub pe [connect.posit.cloud](https://connect.posit.cloud).
2. Alege **Publish → Static**, selectează acest repository, ramura `main` și fișierul principal `index.html`.
3. Activează opțiunea **Automatically publish on push**. Orice actualizare trimisă cu `git push` va republica automat portalul live.

---

## 6. Licență, Atribuire și Declinarea Responsabilității

* **Date cartografice de bază:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, disponibile sub licența **ODbL 1.0**.
* **Motor cartografic:** [OpenLayers](https://openlayers.org/) (licență BSD 2-Clause).
* **Notă metodologică:** Indicatorii privind regimul de înălțime sintetic, populația estimată per clădire și capacitatea teoretică de trafic sunt **valori estimate/sintetice** generate în scop educațional și demonstrativ; aceștia nu înlocuiesc recensămintele oficiale sau studiile de trafic avizate.
