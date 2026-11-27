"""
Seed inicial del catálogo vehicular (marcas, modelos, versiones).
Ejecutar una sola vez: python -m db.seed_catalog
"""
from db.database import SessionLocal, init_db
from db.models import VehicleMarca, VehicleModelo, VehicleVersion

CATALOG = [
    {
        "nombre": "KIA", "pais_origen": "Corea del Sur",
        "modelos": [
            {"nombre": "CERATO", "categoria": "M1", "versiones": [
                {"nombre": "1.6", "num_cilindros": "4", "cilindrada": "1591", "combustible": "GASOLINA"},
                {"nombre": "2.0", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.0 EX", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SPORTAGE", "categoria": "M1", "versiones": [
                {"nombre": "2.0 LX", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.0 EX", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.4 EX 4WD", "num_cilindros": "4", "cilindrada": "2360", "combustible": "GASOLINA"},
            ]},
            {"nombre": "RIO", "categoria": "M1", "versiones": [
                {"nombre": "1.4", "num_cilindros": "4", "cilindrada": "1399", "combustible": "GASOLINA"},
                {"nombre": "1.4 LX", "num_cilindros": "4", "cilindrada": "1399", "combustible": "GASOLINA"},
                {"nombre": "1.6 EX", "num_cilindros": "4", "cilindrada": "1591", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SORENTO", "categoria": "M1", "versiones": [
                {"nombre": "2.4 LX", "num_cilindros": "4", "cilindrada": "2359", "combustible": "GASOLINA"},
                {"nombre": "3.5 EX V6", "num_cilindros": "6", "cilindrada": "3497", "combustible": "GASOLINA"},
            ]},
            {"nombre": "PICANTO", "categoria": "M1", "versiones": [
                {"nombre": "1.0", "num_cilindros": "3", "cilindrada": "998", "combustible": "GASOLINA"},
                {"nombre": "1.2 EX", "num_cilindros": "4", "cilindrada": "1248", "combustible": "GASOLINA"},
            ]},
            {"nombre": "STONIC", "categoria": "M1", "versiones": [
                {"nombre": "1.4 LX", "num_cilindros": "4", "cilindrada": "1399", "combustible": "GASOLINA"},
                {"nombre": "1.4 EX", "num_cilindros": "4", "cilindrada": "1399", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "NISSAN", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "KICKS", "categoria": "M1", "versiones": [
                {"nombre": "1.6 ADVANCE", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "1.6 EXCLUSIVE", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SENTRA", "categoria": "M1", "versiones": [
                {"nombre": "2.0 SENSE", "num_cilindros": "4", "cilindrada": "1997", "combustible": "GASOLINA"},
                {"nombre": "2.0 ADVANCE", "num_cilindros": "4", "cilindrada": "1997", "combustible": "GASOLINA"},
                {"nombre": "2.0 EXCLUSIVE", "num_cilindros": "4", "cilindrada": "1997", "combustible": "GASOLINA"},
            ]},
            {"nombre": "VERSA", "categoria": "M1", "versiones": [
                {"nombre": "1.6 SENSE", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "1.6 ADVANCE", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "FRONTIER", "categoria": "N1", "versiones": [
                {"nombre": "2.5 TDI 4X2", "num_cilindros": "4", "cilindrada": "2488", "combustible": "DIESEL"},
                {"nombre": "2.5 TDI 4X4", "num_cilindros": "4", "cilindrada": "2488", "combustible": "DIESEL"},
            ]},
            {"nombre": "MARCH", "categoria": "M1", "versiones": [
                {"nombre": "1.2 ACTIVE", "num_cilindros": "3", "cilindrada": "1198", "combustible": "GASOLINA"},
                {"nombre": "1.6 ADVANCE", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "X-TRAIL", "categoria": "M1", "versiones": [
                {"nombre": "2.5 SENSE", "num_cilindros": "4", "cilindrada": "2488", "combustible": "GASOLINA"},
                {"nombre": "2.5 ADVANCE 4WD", "num_cilindros": "4", "cilindrada": "2488", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "TOYOTA", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "COROLLA", "categoria": "M1", "versiones": [
                {"nombre": "1.8 XLI", "num_cilindros": "4", "cilindrada": "1794", "combustible": "GASOLINA"},
                {"nombre": "1.8 GLI", "num_cilindros": "4", "cilindrada": "1794", "combustible": "GASOLINA"},
                {"nombre": "2.0 SEG CVT", "num_cilindros": "4", "cilindrada": "1987", "combustible": "GASOLINA"},
            ]},
            {"nombre": "YARIS", "categoria": "M1", "versiones": [
                {"nombre": "1.5 XLI", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
                {"nombre": "1.5 S CVT", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
            ]},
            {"nombre": "HILUX", "categoria": "N1", "versiones": [
                {"nombre": "2.7 4X2 STD", "num_cilindros": "4", "cilindrada": "2694", "combustible": "GASOLINA"},
                {"nombre": "2.8 DX 4X4 TDI", "num_cilindros": "4", "cilindrada": "2755", "combustible": "DIESEL"},
                {"nombre": "2.8 SRX 4X4 TDI AT", "num_cilindros": "4", "cilindrada": "2755", "combustible": "DIESEL"},
            ]},
            {"nombre": "RAV4", "categoria": "M1", "versiones": [
                {"nombre": "2.0 XLI 4X2", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.5 HYBRID 4WD", "num_cilindros": "4", "cilindrada": "2487", "combustible": "HIBRIDO"},
            ]},
            {"nombre": "FORTUNER", "categoria": "M1", "versiones": [
                {"nombre": "2.7 4X2 STD", "num_cilindros": "4", "cilindrada": "2694", "combustible": "GASOLINA"},
                {"nombre": "2.8 TDI 4X4 AT", "num_cilindros": "4", "cilindrada": "2755", "combustible": "DIESEL"},
            ]},
            {"nombre": "RUSH", "categoria": "M1", "versiones": [
                {"nombre": "1.5 STD", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
                {"nombre": "1.5 AT", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "HYUNDAI", "pais_origen": "Corea del Sur",
        "modelos": [
            {"nombre": "ACCENT", "categoria": "M1", "versiones": [
                {"nombre": "1.4 GL MT", "num_cilindros": "4", "cilindrada": "1368", "combustible": "GASOLINA"},
                {"nombre": "1.6 GLS AT", "num_cilindros": "4", "cilindrada": "1591", "combustible": "GASOLINA"},
            ]},
            {"nombre": "ELANTRA", "categoria": "M1", "versiones": [
                {"nombre": "1.6 GLS MT", "num_cilindros": "4", "cilindrada": "1591", "combustible": "GASOLINA"},
                {"nombre": "2.0 GLS AT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
            {"nombre": "TUCSON", "categoria": "M1", "versiones": [
                {"nombre": "2.0 GL 2WD MT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.0 GLS 4WD AT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SANTA FE", "categoria": "M1", "versiones": [
                {"nombre": "2.4 GLS 2WD", "num_cilindros": "4", "cilindrada": "2359", "combustible": "GASOLINA"},
                {"nombre": "3.5 V6 4WD", "num_cilindros": "6", "cilindrada": "3470", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CRETA", "categoria": "M1", "versiones": [
                {"nombre": "1.6 GL MT", "num_cilindros": "4", "cilindrada": "1591", "combustible": "GASOLINA"},
                {"nombre": "2.0 GLS AT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "CHEVROLET", "pais_origen": "Estados Unidos",
        "modelos": [
            {"nombre": "CAPTIVA", "categoria": "M1", "versiones": [
                {"nombre": "2.4 LS FWD MT", "num_cilindros": "4", "cilindrada": "2384", "combustible": "GASOLINA"},
                {"nombre": "3.2 LT AWD AT", "num_cilindros": "6", "cilindrada": "3195", "combustible": "GASOLINA"},
            ]},
            {"nombre": "TRAX", "categoria": "M1", "versiones": [
                {"nombre": "1.8 LS FWD MT", "num_cilindros": "4", "cilindrada": "1796", "combustible": "GASOLINA"},
                {"nombre": "1.8 LTZ FWD AT", "num_cilindros": "4", "cilindrada": "1796", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SPARK", "categoria": "M1", "versiones": [
                {"nombre": "1.0 LS MT", "num_cilindros": "4", "cilindrada": "995", "combustible": "GASOLINA"},
                {"nombre": "1.2 LT AT", "num_cilindros": "4", "cilindrada": "1199", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CRUZE", "categoria": "M1", "versiones": [
                {"nombre": "1.8 LS MT", "num_cilindros": "4", "cilindrada": "1796", "combustible": "GASOLINA"},
                {"nombre": "1.4 LT TURBO AT", "num_cilindros": "4", "cilindrada": "1399", "combustible": "GASOLINA"},
            ]},
            {"nombre": "N300", "categoria": "N1", "versiones": [
                {"nombre": "1.2 STD MT", "num_cilindros": "4", "cilindrada": "1198", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "VOLKSWAGEN", "pais_origen": "Alemania",
        "modelos": [
            {"nombre": "GOLF", "categoria": "M1", "versiones": [
                {"nombre": "1.4 TSI TRENDLINE", "num_cilindros": "4", "cilindrada": "1395", "combustible": "GASOLINA"},
                {"nombre": "1.4 TSI HIGHLINE", "num_cilindros": "4", "cilindrada": "1395", "combustible": "GASOLINA"},
            ]},
            {"nombre": "JETTA", "categoria": "M1", "versiones": [
                {"nombre": "2.0 TRENDLINE MT", "num_cilindros": "4", "cilindrada": "1984", "combustible": "GASOLINA"},
                {"nombre": "1.4 TSI COMFORTLINE", "num_cilindros": "4", "cilindrada": "1395", "combustible": "GASOLINA"},
            ]},
            {"nombre": "POLO", "categoria": "M1", "versiones": [
                {"nombre": "1.6 TRENDLINE MT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "1.6 HIGHLINE AT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "TIGUAN", "categoria": "M1", "versiones": [
                {"nombre": "1.4 TSI TRENDLINE 4X2", "num_cilindros": "4", "cilindrada": "1395", "combustible": "GASOLINA"},
                {"nombre": "2.0 TSI HIGHLINE 4MOTION", "num_cilindros": "4", "cilindrada": "1984", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "FORD", "pais_origen": "Estados Unidos",
        "modelos": [
            {"nombre": "RANGER", "categoria": "N1", "versiones": [
                {"nombre": "2.2 XL 4X2 TDI MT", "num_cilindros": "4", "cilindrada": "2198", "combustible": "DIESEL"},
                {"nombre": "3.2 XLT 4X4 TDI AT", "num_cilindros": "5", "cilindrada": "3198", "combustible": "DIESEL"},
            ]},
            {"nombre": "ECOSPORT", "categoria": "M1", "versiones": [
                {"nombre": "1.5 SE AT", "num_cilindros": "3", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "2.0 TITANIUM 4X4 AT", "num_cilindros": "4", "cilindrada": "1999", "combustible": "GASOLINA"},
            ]},
            {"nombre": "EXPLORER", "categoria": "M1", "versiones": [
                {"nombre": "2.3 ECOBOOST AT", "num_cilindros": "4", "cilindrada": "2300", "combustible": "GASOLINA"},
                {"nombre": "3.5 V6 4WD AT", "num_cilindros": "6", "cilindrada": "3496", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "MITSUBISHI", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "L200", "categoria": "N1", "versiones": [
                {"nombre": "2.4 DI-D 4X2 MT", "num_cilindros": "4", "cilindrada": "2442", "combustible": "DIESEL"},
                {"nombre": "2.4 DI-D 4X4 AT", "num_cilindros": "4", "cilindrada": "2442", "combustible": "DIESEL"},
            ]},
            {"nombre": "OUTLANDER", "categoria": "M1", "versiones": [
                {"nombre": "2.4 CVT 2WD", "num_cilindros": "4", "cilindrada": "2360", "combustible": "GASOLINA"},
                {"nombre": "2.4 CVT 4WD", "num_cilindros": "4", "cilindrada": "2360", "combustible": "GASOLINA"},
            ]},
            {"nombre": "MONTERO SPORT", "categoria": "M1", "versiones": [
                {"nombre": "3.0 V6 4WD MT", "num_cilindros": "6", "cilindrada": "2972", "combustible": "GASOLINA"},
                {"nombre": "2.4 DI-D 4WD AT", "num_cilindros": "4", "cilindrada": "2442", "combustible": "DIESEL"},
            ]},
            {"nombre": "ASX", "categoria": "M1", "versiones": [
                {"nombre": "2.0 CVT 2WD", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.0 CVT 4WD", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "SUZUKI", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "VITARA", "categoria": "M1", "versiones": [
                {"nombre": "1.6 GL MT", "num_cilindros": "4", "cilindrada": "1586", "combustible": "GASOLINA"},
                {"nombre": "1.4 BOOSTERJET AT", "num_cilindros": "4", "cilindrada": "1373", "combustible": "GASOLINA"},
            ]},
            {"nombre": "GRAND VITARA", "categoria": "M1", "versiones": [
                {"nombre": "2.0 MT 2WD", "num_cilindros": "4", "cilindrada": "1995", "combustible": "GASOLINA"},
                {"nombre": "2.4 AT 4WD", "num_cilindros": "4", "cilindrada": "2393", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SWIFT", "categoria": "M1", "versiones": [
                {"nombre": "1.2 GL MT", "num_cilindros": "4", "cilindrada": "1197", "combustible": "GASOLINA"},
                {"nombre": "1.2 GLX AT", "num_cilindros": "4", "cilindrada": "1197", "combustible": "GASOLINA"},
            ]},
            {"nombre": "JIMNY", "categoria": "M1", "versiones": [
                {"nombre": "1.3 JLX MT 4WD", "num_cilindros": "4", "cilindrada": "1328", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "HONDA", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "HR-V", "categoria": "M1", "versiones": [
                {"nombre": "1.8 LX CVT", "num_cilindros": "4", "cilindrada": "1799", "combustible": "GASOLINA"},
                {"nombre": "1.8 EX CVT", "num_cilindros": "4", "cilindrada": "1799", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CR-V", "categoria": "M1", "versiones": [
                {"nombre": "1.5 TURBO LX 2WD CVT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "1.5 TURBO EX 4WD CVT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CIVIC", "categoria": "M1", "versiones": [
                {"nombre": "1.5 TURBO SPORT CVT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "1.5 TURBO EX CVT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
            ]},
            {"nombre": "FIT", "categoria": "M1", "versiones": [
                {"nombre": "1.5 LX CVT", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
                {"nombre": "1.5 EX CVT", "num_cilindros": "4", "cilindrada": "1496", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "MAZDA", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "MAZDA 3", "categoria": "M1", "versiones": [
                {"nombre": "2.0 TOURING MT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.5 GRAND TOURING AT", "num_cilindros": "4", "cilindrada": "2488", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CX-5", "categoria": "M1", "versiones": [
                {"nombre": "2.0 TOURING 2WD AT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.5 GRAND TOURING 4WD AT", "num_cilindros": "4", "cilindrada": "2488", "combustible": "GASOLINA"},
            ]},
            {"nombre": "CX-30", "categoria": "M1", "versiones": [
                {"nombre": "2.0 TOURING AT", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
                {"nombre": "2.5 SIGNATURE AWD AT", "num_cilindros": "4", "cilindrada": "2488", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "SUBARU", "pais_origen": "Japón",
        "modelos": [
            {"nombre": "OUTBACK", "categoria": "M1", "versiones": [
                {"nombre": "2.5i AT AWD", "num_cilindros": "4", "cilindrada": "2498", "combustible": "GASOLINA"},
                {"nombre": "3.6R AT AWD", "num_cilindros": "6", "cilindrada": "3630", "combustible": "GASOLINA"},
            ]},
            {"nombre": "FORESTER", "categoria": "M1", "versiones": [
                {"nombre": "2.0 XS AT AWD", "num_cilindros": "4", "cilindrada": "1995", "combustible": "GASOLINA"},
                {"nombre": "2.5 XT TURBO AT AWD", "num_cilindros": "4", "cilindrada": "2457", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "RENAULT", "pais_origen": "Francia",
        "modelos": [
            {"nombre": "DUSTER", "categoria": "M1", "versiones": [
                {"nombre": "1.6 EXPRESSION MT 4X2", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "2.0 PRIVILEGE AT 4X4", "num_cilindros": "4", "cilindrada": "1998", "combustible": "GASOLINA"},
            ]},
            {"nombre": "SANDERO", "categoria": "M1", "versiones": [
                {"nombre": "1.6 AUTHENTIQUE MT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "1.6 PRIVILEGE AT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "LOGAN", "categoria": "M1", "versiones": [
                {"nombre": "1.6 EXPRESSION MT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
            ]},
            {"nombre": "KWID", "categoria": "M1", "versiones": [
                {"nombre": "1.0 LIFE MT", "num_cilindros": "3", "cilindrada": "999", "combustible": "GASOLINA"},
                {"nombre": "1.0 ZEN AT", "num_cilindros": "3", "cilindrada": "999", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "PEUGEOT", "pais_origen": "Francia",
        "modelos": [
            {"nombre": "208", "categoria": "M1", "versiones": [
                {"nombre": "1.2 PURETECH ACTIVE MT", "num_cilindros": "3", "cilindrada": "1199", "combustible": "GASOLINA"},
                {"nombre": "1.6 BLUEHDI ALLURE MT", "num_cilindros": "4", "cilindrada": "1560", "combustible": "DIESEL"},
            ]},
            {"nombre": "2008", "categoria": "M1", "versiones": [
                {"nombre": "1.6 ACTIVE AT", "num_cilindros": "4", "cilindrada": "1598", "combustible": "GASOLINA"},
                {"nombre": "1.2 PURETECH ALLURE AT", "num_cilindros": "3", "cilindrada": "1199", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "CHERY", "pais_origen": "China",
        "modelos": [
            {"nombre": "TIGGO 2", "categoria": "M1", "versiones": [
                {"nombre": "1.5 MT", "num_cilindros": "4", "cilindrada": "1497", "combustible": "GASOLINA"},
                {"nombre": "1.5 CVT", "num_cilindros": "4", "cilindrada": "1497", "combustible": "GASOLINA"},
            ]},
            {"nombre": "TIGGO 5X", "categoria": "M1", "versiones": [
                {"nombre": "1.5T CVT", "num_cilindros": "4", "cilindrada": "1497", "combustible": "GASOLINA"},
            ]},
            {"nombre": "ARRIZO 5", "categoria": "M1", "versiones": [
                {"nombre": "1.5 MT", "num_cilindros": "4", "cilindrada": "1497", "combustible": "GASOLINA"},
                {"nombre": "1.5T CVT", "num_cilindros": "4", "cilindrada": "1497", "combustible": "GASOLINA"},
            ]},
        ],
    },
    {
        "nombre": "MG", "pais_origen": "China",
        "modelos": [
            {"nombre": "ZS", "categoria": "M1", "versiones": [
                {"nombre": "1.5 MT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "1.5 AT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
            ]},
            {"nombre": "HS", "categoria": "M1", "versiones": [
                {"nombre": "1.5T AT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "2.0T AT 4WD", "num_cilindros": "4", "cilindrada": "1991", "combustible": "GASOLINA"},
            ]},
            {"nombre": "RX5", "categoria": "M1", "versiones": [
                {"nombre": "1.5T MT", "num_cilindros": "4", "cilindrada": "1498", "combustible": "GASOLINA"},
                {"nombre": "2.0T AT 4WD", "num_cilindros": "4", "cilindrada": "1991", "combustible": "GASOLINA"},
            ]},
        ],
    },
]


def run():
    init_db()
    db = SessionLocal()
    try:
        if db.query(VehicleMarca).count() > 0:
            print("Catálogo ya tiene datos. Seed omitido.")
            return

        total_marcas = total_modelos = total_versiones = 0
        for m_data in CATALOG:
            modelos_data = m_data.pop("modelos", [])
            marca = VehicleMarca(**m_data)
            db.add(marca)
            db.flush()
            total_marcas += 1

            for mod_data in modelos_data:
                versiones_data = mod_data.pop("versiones", [])
                mod_data["nombre"] = mod_data["nombre"].upper()
                modelo = VehicleModelo(marca_id=marca.id, **mod_data)
                db.add(modelo)
                db.flush()
                total_modelos += 1

                for ver_data in versiones_data:
                    ver = VehicleVersion(modelo_id=modelo.id, **ver_data)
                    db.add(ver)
                    total_versiones += 1

        db.commit()
        print(f"Seed OK: {total_marcas} marcas, {total_modelos} modelos, {total_versiones} versiones")
    finally:
        db.close()


if __name__ == "__main__":
    run()
