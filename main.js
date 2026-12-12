// 1. Instanțierea hărții și asocierea ei cu elementul HTML care are ID-ul 'map'
const map = new ol.Map({
    target: 'map',

    // Stratul de bază raster (OpenStreetMap)
    layers: [
        new ol.layer.Tile({
            source: new ol.source.OSM(),
            opacity: 0.5 // <-- 50% opacitate pentru a evidenția straturile tematice
        })
    ],

    // Controalele implicite (Zoom In/Out)
    controls: ol.control.defaults.defaults(),

    // View-ul hărții centrat pe Pitești
    view: new ol.View({
        center: ol.proj.fromLonLat([24.8667, 44.8500]),
        zoom: 15
    })
});

// 2. Definirea funcțiilor de stilizare tematică
const straziStyleFunction = function (feature) {
    const capacitate = Number(feature.get('capacitate_trafic')) || 0;

    let culoare = '#2ecc71'; // Verde (trafic redus)
    let grosime = 2;

    if (capacitate > 1000) {
        culoare = '#e74c3c'; // Roșu (trafic intens)
        grosime = 4;
    } else if (capacitate >= 500 && capacitate <= 1000) {
        culoare = '#f39c12'; // Portocaliu (trafic mediu)
        grosime = 3;
    }

    return new ol.style.Style({
        stroke: new ol.style.Stroke({
            color: culoare,
            width: grosime
        })
    });
};

const cladiriStyleFunction = function (feature) {
    const locuitori = Number(feature.get('nr_locuitori_estimat')) || 0;

    let culoareFill = 'rgba(174, 214, 241, 0.7)'; // Albastru deschis (<= 15 locuitori)

    if (locuitori > 50) {
        culoareFill = 'rgba(27, 79, 114, 0.7)';   // Albastru închis (> 50 locuitori)
    } else if (locuitori > 15) {
        culoareFill = 'rgba(52, 152, 219, 0.7)';  // Albastru mediu (16 - 50 locuitori)
    }

    return new ol.style.Style({
        fill: new ol.style.Fill({
            color: culoareFill
        }),
        stroke: new ol.style.Stroke({
            color: '#1b4f72',
            width: 0.8
        })
    });
};

// 3. Crearea sursei și stratului vectorial pentru rețeaua stradală (cu stil dinamic)
const straziSource = new ol.source.Vector({
    url: 'strazi.geojson',
    format: new ol.format.GeoJSON()
});

const straziLayer = new ol.layer.Vector({
    source: straziSource,
    style: straziStyleFunction
});

// 4. Crearea sursei și stratului vectorial pentru amprentele clădirilor (cu stil Choropleth)
const cladiriSource = new ol.source.Vector({
    url: 'cladiri.geojson',
    format: new ol.format.GeoJSON()
});

const cladiriLayer = new ol.layer.Vector({
    source: cladiriSource,
    style: cladiriStyleFunction
});

// 5. Adăugarea straturilor peste harta de bază (clădirile deasupra străzilor)
map.addLayer(straziLayer);
map.addLayer(cladiriLayer);

// =========================================================================
// 6. INTERACTIVITATE: POP-UP HTML CU ol.Overlay LA CLICK (singleclick)
// =========================================================================
const popupContainer = document.getElementById('popup');
const popupContent = document.getElementById('popup-content');
const popupCloser = document.getElementById('popup-closer');

// 6.1. Instanțierea obiectului ol.Overlay legat de elementul HTML #popup
const popupOverlay = new ol.Overlay({
    element: popupContainer,
    autoPan: {
        animation: {
            duration: 250 // Mută lin harta dacă pop-up-ul iese parțial din ecran
        }
    }
});
map.addOverlay(popupOverlay);

// 6.2. Închiderea pop-up-ului la click pe butonul "✕"
popupCloser.onclick = function () {
    popupOverlay.setPosition(undefined);
    popupCloser.blur();
    return false;
};

// 6.3. Captarea evenimentului singleclick și inspecția obiectului de sub cursor
map.on('singleclick', function (evt) {
    let featureGasit = false;

    // hitTolerance: 5 ușurează selectarea liniilor subțiri ale străzilor
    map.forEachFeatureAtPixel(
        evt.pixel,
        function (feature, layer) {
            if (layer === cladiriLayer) {
                const nume = feature.get('name') || feature.get('addr.housename') || 'Clădire fără denumire';
                const locuitori = feature.get('nr_locuitori_estimat') ?? 'N/A';
                const etaje = feature.get('regim_inaltime_sintetic') ?? 'N/A';
                const aria = feature.get('aria_sol_mp')
                    ? Math.round(Number(feature.get('aria_sol_mp'))) + ' mp'
                    : 'N/A';

                popupContent.innerHTML = `
                    <div class="popup-title"><b>${nume}</b></div>
                    <div class="popup-row"><b>Estimare locuitori:</b> ${locuitori}</div>
                    <div class="popup-row"><b>Regim înălțime:</b> ${etaje} etaje</div>
                    <div class="popup-row"><b>Amprentă la sol:</b> ${aria}</div>
                `;

                popupOverlay.setPosition(evt.coordinate);
                featureGasit = true;
                return true; // Oprește căutarea după primul obiect detectat
            }

            if (layer === straziLayer) {
                const nume = feature.get('name') || 'Stradă fără denumire';
                const capacitate = feature.get('capacitate_trafic') ?? 'N/A';
                const tip = feature.get('highway') || 'N/A';

                popupContent.innerHTML = `
                    <div class="popup-title"><b>${nume}</b></div>
                    <div class="popup-row"><b>Capacitate trafic:</b> ${capacitate} auto/oră</div>
                    <div class="popup-row"><b>Tip arteră:</b> ${tip}</div>
                `;

                popupOverlay.setPosition(evt.coordinate);
                featureGasit = true;
                return true;
            }
        },
        { hitTolerance: 5 }
    );

    // Dacă utilizatorul a dat click pe spațiu gol, ascundem pop-up-ul
    if (!featureGasit) {
        popupOverlay.setPosition(undefined);
    }
});

// 6.4. Feedback vizual: schimbă cursorul în "pointer" (mânuță) peste clădiri/străzi
map.on('pointermove', function (evt) {
    if (evt.dragging) return;
    const hit = map.hasFeatureAtPixel(evt.pixel, { hitTolerance: 5 });
    map.getTargetElement().style.cursor = hit ? 'pointer' : '';
});