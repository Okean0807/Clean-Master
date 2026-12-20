// GENERIERT von scripts/build-city-maps.mjs (v1.70.0) – nicht von Hand ändern.
// Zonen-Tabelle je Stadt: Einkommensklasse, Mittelpunkt (m), Fahrzeit [min] und Straßenkilometer zwischen den Zonen (Dijkstra auf dem Kartengraphen).
export interface CityZoneMeta { id: string; name: string; sub: boolean; cls: 'LUXUS' | 'GEHOBEN' | 'BUERGERLICH' | 'ARBEITER' | 'BRENNPUNKT'; x: number; y: number }
export interface CityMeta { id: string; name: string; blurb: string; zones: CityZoneMeta[]; travel: number[][]; km: number[][] }
export const CITY_META: Record<string, CityMeta> = {
 "hannover": {
  "id": "hannover",
  "name": "Hannover",
  "blurb": "Messestadt an der Leine – Eilenriede, Maschsee, Messeschnellweg",
  "zones": [
   {
    "id": "mitte",
    "name": "Altstadt / Mitte",
    "sub": false,
    "cls": "GEHOBEN",
    "x": -816,
    "y": 221
   },
   {
    "id": "list",
    "name": "List / Oststadt",
    "sub": false,
    "cls": "LUXUS",
    "x": 816,
    "y": -1990
   },
   {
    "id": "linden",
    "name": "Linden-Limmer",
    "sub": false,
    "cls": "ARBEITER",
    "x": -3058,
    "y": 774
   },
   {
    "id": "buchholz",
    "name": "Buchholz-Kleefeld",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 3942,
    "y": 221
   },
   {
    "id": "sued",
    "name": "Südstadt / Bult",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 136,
    "y": 2764
   },
   {
    "id": "vahrenwald",
    "name": "Vahrenwald / Stöcken",
    "sub": false,
    "cls": "BRENNPUNKT",
    "x": -3058,
    "y": -3538
   },
   {
    "id": "laatzen",
    "name": "Laatzen",
    "sub": true,
    "cls": "GEHOBEN",
    "x": 3738,
    "y": 7408
   },
   {
    "id": "langenhagen",
    "name": "Langenhagen",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": -544,
    "y": -7740
   },
   {
    "id": "isernhagen",
    "name": "Isernhagen",
    "sub": true,
    "cls": "LUXUS",
    "x": 5777,
    "y": -6082
   },
   {
    "id": "garbsen",
    "name": "Garbsen",
    "sub": true,
    "cls": "ARBEITER",
    "x": -10194,
    "y": -4755
   }
  ],
  "travel": [
   [
    5,
    11,
    12,
    23,
    10,
    16,
    24,
    19,
    21,
    24
   ],
   [
    11,
    5,
    19,
    26,
    15,
    15,
    31,
    19,
    16,
    27
   ],
   [
    12,
    19,
    5,
    28,
    14,
    17,
    29,
    24,
    28,
    23
   ],
   [
    23,
    26,
    28,
    5,
    18,
    30,
    24,
    23,
    21,
    36
   ],
   [
    10,
    15,
    14,
    18,
    5,
    21,
    21,
    25,
    25,
    29
   ],
   [
    16,
    15,
    17,
    30,
    21,
    5,
    36,
    16,
    25,
    23
   ],
   [
    24,
    31,
    29,
    24,
    21,
    36,
    5,
    29,
    27,
    42
   ],
   [
    19,
    19,
    24,
    23,
    25,
    16,
    29,
    5,
    16,
    19
   ],
   [
    21,
    16,
    28,
    21,
    25,
    25,
    27,
    16,
    5,
    28
   ],
   [
    24,
    27,
    23,
    36,
    29,
    23,
    42,
    19,
    28,
    5
   ]
  ],
  "km": [
   [
    2,
    3.7,
    3.4,
    8.3,
    2.4,
    6.1,
    11.5,
    9.6,
    10.8,
    11.8
   ],
   [
    3.7,
    2,
    7.4,
    9.5,
    5.3,
    4.8,
    14.6,
    8.8,
    7.5,
    14.1
   ],
   [
    3.4,
    7.4,
    2,
    10.6,
    4.2,
    6,
    12.8,
    11.3,
    14.5,
    10.6
   ],
   [
    8.3,
    9.5,
    10.6,
    2,
    6.4,
    24.2,
    15.5,
    17.9,
    11.5,
    30.5
   ],
   [
    2.4,
    5.3,
    4.2,
    6.4,
    2,
    8.2,
    10.4,
    11.7,
    12.4,
    14.2
   ],
   [
    6.1,
    4.8,
    6,
    24.2,
    8.2,
    2,
    17.5,
    6.4,
    11.1,
    9.2
   ],
   [
    11.5,
    14.6,
    12.8,
    15.5,
    10.4,
    17.5,
    2,
    27.5,
    21.1,
    40.2
   ],
   [
    9.6,
    8.8,
    11.3,
    17.9,
    11.7,
    6.4,
    27.5,
    2,
    9.5,
    13.6
   ],
   [
    10.8,
    7.5,
    14.5,
    11.5,
    12.4,
    11.1,
    21.1,
    9.5,
    2,
    22.1
   ],
   [
    11.8,
    14.1,
    10.6,
    30.5,
    14.2,
    9.2,
    40.2,
    13.6,
    22.1,
    2
   ]
  ]
 },
 "hamburg": {
  "id": "hamburg",
  "name": "Hamburg",
  "blurb": "Hafenstadt an Elbe und Alster – HafenCity, Speicherstadt, Außenalster",
  "zones": [
   {
    "id": "mitte",
    "name": "Mitte / HafenCity",
    "sub": false,
    "cls": "GEHOBEN",
    "x": 331,
    "y": 553
   },
   {
    "id": "altona",
    "name": "Altona",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": -4299,
    "y": -221
   },
   {
    "id": "eimsbuettel",
    "name": "Eimsbüttel",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": -2976,
    "y": -3317
   },
   {
    "id": "eppendorf",
    "name": "Eppendorf / Winterhude",
    "sub": false,
    "cls": "LUXUS",
    "x": 331,
    "y": -4644
   },
   {
    "id": "wandsbek",
    "name": "Wandsbek",
    "sub": false,
    "cls": "ARBEITER",
    "x": 5622,
    "y": -2764
   },
   {
    "id": "harburg",
    "name": "Harburg",
    "sub": false,
    "cls": "BRENNPUNKT",
    "x": -992,
    "y": 9620
   },
   {
    "id": "norderstedt",
    "name": "Norderstedt",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": -661,
    "y": -16586
   },
   {
    "id": "pinneberg",
    "name": "Pinneberg",
    "sub": true,
    "cls": "GEHOBEN",
    "x": -13228,
    "y": -11942
   },
   {
    "id": "ahrensburg",
    "name": "Ahrensburg",
    "sub": true,
    "cls": "LUXUS",
    "x": 15873,
    "y": -13822
   },
   {
    "id": "seevetal",
    "name": "Seevetal",
    "sub": true,
    "cls": "ARBEITER",
    "x": -3307,
    "y": 16586
   }
  ],
  "travel": [
   [
    5,
    16,
    18,
    17,
    19,
    23,
    35,
    38,
    40,
    31
   ],
   [
    16,
    5,
    13,
    19,
    28,
    28,
    30,
    26,
    45,
    34
   ],
   [
    18,
    13,
    5,
    12,
    28,
    30,
    29,
    28,
    45,
    37
   ],
   [
    17,
    19,
    12,
    5,
    21,
    30,
    22,
    33,
    39,
    41
   ],
   [
    19,
    28,
    28,
    21,
    5,
    28,
    34,
    45,
    26,
    33
   ],
   [
    23,
    28,
    30,
    30,
    28,
    5,
    45,
    44,
    42,
    16
   ],
   [
    35,
    30,
    29,
    22,
    34,
    45,
    5,
    38,
    45,
    45
   ],
   [
    38,
    26,
    28,
    33,
    45,
    44,
    38,
    5,
    45,
    45
   ],
   [
    40,
    45,
    45,
    39,
    26,
    42,
    45,
    45,
    5,
    45
   ],
   [
    31,
    34,
    37,
    41,
    33,
    16,
    45,
    45,
    45,
    5
   ]
  ],
  "km": [
   [
    2,
    5.1,
    5.6,
    5.8,
    7.3,
    10,
    18.3,
    19.7,
    22.5,
    20.5
   ],
   [
    5.1,
    2,
    4.3,
    6.4,
    11.1,
    11.1,
    20.6,
    14.9,
    26.3,
    22.8
   ],
   [
    5.6,
    4.3,
    2,
    3.5,
    12.6,
    14.5,
    17.8,
    15.3,
    25.6,
    26.1
   ],
   [
    5.8,
    6.4,
    3.5,
    2,
    10,
    15,
    12.7,
    20.6,
    22.9,
    31
   ],
   [
    7.3,
    11.1,
    12.6,
    10,
    2,
    20.4,
    19.5,
    27.3,
    15.2,
    26.3
   ],
   [
    10,
    11.1,
    14.5,
    15,
    20.4,
    2,
    36.5,
    31.3,
    34.8,
    8
   ],
   [
    18.3,
    20.6,
    17.8,
    12.7,
    19.5,
    36.5,
    2,
    20,
    32.4,
    39.1
   ],
   [
    19.7,
    14.9,
    15.3,
    20.6,
    27.3,
    31.3,
    20,
    2,
    40.3,
    33.9
   ],
   [
    22.5,
    26.3,
    25.6,
    22.9,
    15.2,
    34.8,
    32.4,
    40.3,
    2,
    40.8
   ],
   [
    20.5,
    22.8,
    26.1,
    31,
    26.3,
    8,
    39.1,
    33.9,
    40.8,
    2
   ]
  ]
 },
 "berlin": {
  "id": "berlin",
  "name": "Berlin",
  "blurb": "Hauptstadt an Spree und Havel – Tiergarten, Landwehrkanal, Stadtring A100",
  "zones": [
   {
    "id": "mitte",
    "name": "Mitte",
    "sub": false,
    "cls": "GEHOBEN",
    "x": 1895,
    "y": 4202
   },
   {
    "id": "charlottenburg",
    "name": "Charlottenburg-Wilmersdorf",
    "sub": false,
    "cls": "LUXUS",
    "x": -5076,
    "y": 6082
   },
   {
    "id": "kreuzberg",
    "name": "Friedrichshain-Kreuzberg",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 4399,
    "y": 6303
   },
   {
    "id": "pankow",
    "name": "Pankow / Prenzlauer Berg",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 3045,
    "y": -553
   },
   {
    "id": "neukoelln",
    "name": "Neukölln",
    "sub": false,
    "cls": "BRENNPUNKT",
    "x": 4399,
    "y": 9952
   },
   {
    "id": "spandau",
    "name": "Spandau",
    "sub": false,
    "cls": "ARBEITER",
    "x": -11843,
    "y": 2764
   },
   {
    "id": "potsdam",
    "name": "Potsdam",
    "sub": true,
    "cls": "GEHOBEN",
    "x": -20979,
    "y": 18245
   },
   {
    "id": "schoenefeld",
    "name": "Schönefeld",
    "sub": true,
    "cls": "ARBEITER",
    "x": 8459,
    "y": 19350
   },
   {
    "id": "oranienburg",
    "name": "Oranienburg",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": -9136,
    "y": -21230
   },
   {
    "id": "bernau",
    "name": "Bernau",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": 14550,
    "y": -13048
   }
  ],
  "travel": [
   [
    5,
    19,
    13,
    16,
    21,
    30,
    45,
    39,
    45,
    40
   ],
   [
    19,
    5,
    23,
    27,
    27,
    20,
    34,
    36,
    45,
    45
   ],
   [
    13,
    23,
    5,
    23,
    13,
    30,
    45,
    31,
    45,
    45
   ],
   [
    16,
    27,
    23,
    5,
    30,
    30,
    45,
    45,
    45,
    32
   ],
   [
    21,
    27,
    13,
    30,
    5,
    30,
    45,
    22,
    45,
    45
   ],
   [
    30,
    20,
    30,
    30,
    30,
    5,
    45,
    41,
    45,
    45
   ],
   [
    45,
    34,
    45,
    45,
    45,
    45,
    5,
    45,
    45,
    45
   ],
   [
    39,
    36,
    31,
    45,
    22,
    41,
    45,
    5,
    45,
    45
   ],
   [
    45,
    45,
    45,
    45,
    45,
    45,
    45,
    45,
    5,
    33
   ],
   [
    40,
    45,
    45,
    32,
    45,
    45,
    45,
    45,
    33,
    5
   ]
  ],
  "km": [
   [
    2,
    8.6,
    3.8,
    5,
    7.8,
    18.9,
    29.3,
    21.3,
    29.9,
    23.7
   ],
   [
    8.6,
    2,
    10.2,
    17,
    20.3,
    9.3,
    20.8,
    28.3,
    37.1,
    35.4
   ],
   [
    3.8,
    10.2,
    2,
    9.6,
    3.9,
    18,
    31,
    17.3,
    33.3,
    26.8
   ],
   [
    5,
    17,
    9.6,
    2,
    13.7,
    19.4,
    37.1,
    43.3,
    26.7,
    19
   ],
   [
    7.8,
    20.3,
    3.9,
    13.7,
    2,
    27.6,
    35.4,
    13.5,
    55.3,
    30.9
   ],
   [
    18.9,
    9.3,
    18,
    19.4,
    27.6,
    2,
    29.4,
    35.6,
    34.2,
    37.8
   ],
   [
    29.3,
    20.8,
    31,
    37.1,
    35.4,
    29.4,
    2,
    43.4,
    48.3,
    75.8
   ],
   [
    21.3,
    28.3,
    17.3,
    43.3,
    13.5,
    35.6,
    43.4,
    2,
    63.4,
    44.3
   ],
   [
    29.9,
    37.1,
    33.3,
    26.7,
    55.3,
    34.2,
    48.3,
    63.4,
    2,
    29.4
   ],
   [
    23.7,
    35.4,
    26.8,
    19,
    30.9,
    37.8,
    75.8,
    44.3,
    29.4,
    2
   ]
  ]
 },
 "muenchen": {
  "id": "muenchen",
  "name": "München",
  "blurb": "Isarmetropole – Englischer Garten, Mittlerer Ring, A9/A99",
  "zones": [
   {
    "id": "altstadt",
    "name": "Altstadt-Lehel",
    "sub": false,
    "cls": "GEHOBEN",
    "x": 371,
    "y": 1106
   },
   {
    "id": "schwabing",
    "name": "Schwabing",
    "sub": false,
    "cls": "LUXUS",
    "x": 371,
    "y": -1880
   },
   {
    "id": "bogenhausen",
    "name": "Bogenhausen",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 4085,
    "y": 0
   },
   {
    "id": "sendling",
    "name": "Sendling",
    "sub": false,
    "cls": "ARBEITER",
    "x": -2599,
    "y": 3870
   },
   {
    "id": "pasing",
    "name": "Pasing",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": -8393,
    "y": 0
   },
   {
    "id": "neuperlach",
    "name": "Neuperlach",
    "sub": false,
    "cls": "BRENNPUNKT",
    "x": 5570,
    "y": 5529
   },
   {
    "id": "garching",
    "name": "Garching",
    "sub": true,
    "cls": "GEHOBEN",
    "x": 5719,
    "y": -11057
   },
   {
    "id": "unterhaching",
    "name": "Unterhaching",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": 2599,
    "y": 9399
   },
   {
    "id": "gruenwald",
    "name": "Grünwald",
    "sub": true,
    "cls": "LUXUS",
    "x": -3342,
    "y": 12163
   },
   {
    "id": "dachau",
    "name": "Dachau",
    "sub": true,
    "cls": "ARBEITER",
    "x": -10398,
    "y": -12384
   }
  ],
  "travel": [
   [
    5,
    9,
    13,
    15,
    18,
    18,
    25,
    22,
    27,
    33
   ],
   [
    9,
    5,
    15,
    20,
    22,
    22,
    19,
    27,
    32,
    29
   ],
   [
    13,
    15,
    5,
    24,
    27,
    15,
    27,
    29,
    34,
    36
   ],
   [
    15,
    20,
    24,
    5,
    18,
    21,
    36,
    19,
    18,
    35
   ],
   [
    18,
    22,
    27,
    18,
    5,
    30,
    34,
    29,
    29,
    28
   ],
   [
    18,
    22,
    15,
    21,
    30,
    5,
    34,
    23,
    28,
    43
   ],
   [
    25,
    19,
    27,
    36,
    34,
    34,
    5,
    43,
    45,
    28
   ],
   [
    22,
    27,
    29,
    19,
    29,
    23,
    43,
    5,
    23,
    45
   ],
   [
    27,
    32,
    34,
    18,
    29,
    28,
    45,
    23,
    5,
    45
   ],
   [
    33,
    29,
    36,
    35,
    28,
    43,
    28,
    45,
    45,
    5
   ]
  ],
  "km": [
   [
    2,
    3,
    3.9,
    5.1,
    9.3,
    8.1,
    15.4,
    10.2,
    12.8,
    18.3
   ],
   [
    3,
    2,
    6.3,
    8.1,
    12.5,
    12.4,
    12.4,
    13.2,
    15.8,
    17.3
   ],
   [
    3.9,
    6.3,
    2,
    9,
    13.1,
    5.2,
    16.7,
    14.4,
    18.5,
    21.6
   ],
   [
    5.1,
    8.1,
    9,
    2,
    8.5,
    11.6,
    20.4,
    8.9,
    9.5,
    21.3
   ],
   [
    9.3,
    12.5,
    13.1,
    8.5,
    2,
    19.3,
    22.9,
    16.6,
    17.2,
    17.8
   ],
   [
    8.1,
    12.4,
    5.2,
    11.6,
    19.3,
    2,
    22.8,
    12.9,
    17,
    27.7
   ],
   [
    15.4,
    12.4,
    16.7,
    20.4,
    22.9,
    22.8,
    2,
    25.6,
    28.2,
    19.6
   ],
   [
    10.2,
    13.2,
    14.4,
    8.9,
    16.6,
    12.9,
    25.6,
    2,
    9.4,
    29.4
   ],
   [
    12.8,
    15.8,
    18.5,
    9.5,
    17.2,
    17,
    28.2,
    9.4,
    2,
    29.9
   ],
   [
    18.3,
    17.3,
    21.6,
    21.3,
    17.8,
    27.7,
    19.6,
    29.4,
    29.9,
    2
   ]
  ]
 },
 "koeln": {
  "id": "koeln",
  "name": "Köln",
  "blurb": "Domstadt am Rhein – Grüngürtel, Ringe, A1/A3/A4/A57",
  "zones": [
   {
    "id": "innenstadt",
    "name": "Innenstadt / Altstadt",
    "sub": false,
    "cls": "GEHOBEN",
    "x": 351,
    "y": 1327
   },
   {
    "id": "ehrenfeld",
    "name": "Ehrenfeld",
    "sub": false,
    "cls": "ARBEITER",
    "x": -2455,
    "y": -221
   },
   {
    "id": "lindenthal",
    "name": "Lindenthal",
    "sub": false,
    "cls": "LUXUS",
    "x": -3507,
    "y": 2764
   },
   {
    "id": "nippes",
    "name": "Nippes",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 0,
    "y": -2764
   },
   {
    "id": "deutz",
    "name": "Deutz / Kalk",
    "sub": false,
    "cls": "BUERGERLICH",
    "x": 3156,
    "y": 1659
   },
   {
    "id": "chorweiler",
    "name": "Chorweiler",
    "sub": false,
    "cls": "BRENNPUNKT",
    "x": -4208,
    "y": -7740
   },
   {
    "id": "leverkusen",
    "name": "Leverkusen",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": 2455,
    "y": -9399
   },
   {
    "id": "bergisch",
    "name": "Bergisch Gladbach",
    "sub": true,
    "cls": "GEHOBEN",
    "x": 12624,
    "y": -4644
   },
   {
    "id": "huerth",
    "name": "Hürth",
    "sub": true,
    "cls": "ARBEITER",
    "x": -5260,
    "y": 8293
   },
   {
    "id": "frechen",
    "name": "Frechen",
    "sub": true,
    "cls": "BUERGERLICH",
    "x": -9117,
    "y": 4423
   }
  ],
  "travel": [
   [
    5,
    13,
    14,
    13,
    13,
    22,
    25,
    30,
    21,
    19
   ],
   [
    13,
    5,
    14,
    14,
    22,
    19,
    27,
    39,
    25,
    20
   ],
   [
    14,
    14,
    5,
    20,
    23,
    26,
    31,
    33,
    16,
    16
   ],
   [
    13,
    14,
    20,
    5,
    21,
    19,
    18,
    32,
    28,
    26
   ],
   [
    13,
    22,
    23,
    21,
    5,
    30,
    23,
    22,
    27,
    26
   ],
   [
    22,
    19,
    26,
    19,
    30,
    5,
    24,
    45,
    33,
    24
   ],
   [
    25,
    27,
    31,
    18,
    23,
    24,
    5,
    26,
    34,
    33
   ],
   [
    30,
    39,
    33,
    32,
    22,
    45,
    26,
    5,
    36,
    36
   ],
   [
    21,
    25,
    16,
    28,
    27,
    33,
    34,
    36,
    5,
    19
   ],
   [
    19,
    20,
    16,
    26,
    26,
    24,
    33,
    36,
    19,
    5
   ]
  ],
  "km": [
   [
    2,
    3.6,
    5.7,
    4.4,
    3.7,
    13.7,
    11.1,
    15.5,
    10.2,
    10.2
   ],
   [
    3.6,
    2,
    4.6,
    5.5,
    7.3,
    12.6,
    13.2,
    19.1,
    10.4,
    9.1
   ],
   [
    5.7,
    4.6,
    2,
    9.2,
    9.4,
    16.4,
    29,
    26.1,
    6.3,
    7.1
   ],
   [
    4.4,
    5.5,
    9.2,
    2,
    7.2,
    8.8,
    8.4,
    15.2,
    14.2,
    13.7
   ],
   [
    3.7,
    7.3,
    9.4,
    7.2,
    2,
    17.4,
    15.8,
    11.8,
    15,
    15.6
   ],
   [
    13.7,
    12.6,
    16.4,
    8.8,
    17.4,
    2,
    8.6,
    21,
    28.5,
    17.5
   ],
   [
    11.1,
    13.2,
    29,
    8.4,
    15.8,
    8.6,
    2,
    18.8,
    31.4,
    32
   ],
   [
    15.5,
    19.1,
    26.1,
    15.2,
    11.8,
    21,
    18.8,
    2,
    28.5,
    29.1
   ],
   [
    10.2,
    10.4,
    6.3,
    14.2,
    15,
    28.5,
    31.4,
    28.5,
    2,
    9.6
   ],
   [
    10.2,
    9.1,
    7.1,
    13.7,
    15.6,
    17.5,
    32,
    29.1,
    9.6,
    2
   ]
  ]
 }
};
export const CITY_IDS = ["hannover","hamburg","berlin","muenchen","koeln"] as const;
