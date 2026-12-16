export const sectionDefinitions = [
  {id: 'body-interior', name: 'Body & Interior Parts', categoryIds: []},
  {id: 'brakes', name: 'Braking Parts', sourceCategory: 'Braking Parts', categoryIds: ['brake_repair_kit', 'brake_system_components', 'brake_caliper_brackets', 'brake_calipers']},
  {id: 'cooling', name: 'Cooling System', sourceCategory: 'Cooling System', categoryIds: ['thermostats']},
  {id: 'electrics', name: 'Electro', sourceCategory: 'Electro', categoryIds: ['fuel_pump', 'starter', 'stop_signal_sensors', 'knock_sensors', 'speed_sensors']},
  {id: 'engine', name: 'Engine Parts', sourceCategory: 'Engine Parts', categoryIds: ['engine_gasket', 'engine_valves', 'oil_seals', 'oil_scraper_caps']},
  {id: 'ignition', name: 'Ignition System', sourceCategory: 'Ignition System', categoryIds: ['spark_plugs']},
  {id: 'steering', name: 'Steering System', sourceCategory: 'Steering System', categoryIds: ['power_steering_pump']},
  {id: 'suspension-transmission', name: 'Suspension & Transmission Parts', categoryIds: []}
];

export const catalogPresentation = {
  "initialProductCount": 6,
  "loadMoreCount": 20,
  "productQualityNote": "Продукция выпускается на 47 заводах с применением современных технологий и проходит строгий контроль качества на каждом этапе производства",
  "packageFields": [
    "Длина упаковки, мм",
    "Ширина упаковки, мм",
    "Высота упаковки, мм"
  ],
  "groupPhotoByName": {
    "датчики включения стоп-сигнала": "group-part-images/generated-vehicle-sensors.png",
    "датчики детонации": "group-part-images/generated-vehicle-sensors.png",
    "датчики скорости": "group-part-images/generated-vehicle-sensors.png",
    "клапана двигателя": "group-part-images/product-07.png",
    "колпачки маслосъемные": "group-part-images/generated-valve-stem-seals.png",
    "комплектующие тормозных систем": "group-part-images/product-10.png",
    "насосы гур": "group-part-images/product-06.png",
    "насосы и модули топливные": "group-part-images/generated-fuel-pump.png",
    "прокладки двс": "group-part-images/product-08.png",
    "ремкомплект тормозных механизмов": "group-part-images/generated-drum-shoes.png",
    "сальники": "group-part-images/generated-oil-seal.png",
    "свечи зажигания": "group-part-images/generated-spark-plugs.png",
    "скобы тормозных суппортов": "group-part-images/product-09.png",
    "стартеры": "group-part-images/generated-starter.png",
    "термостаты": "group-part-images/generated-thermostat.png",
    "тормозные суппорта в сборе": "group-part-images/generated-brakes.png"
  }
};
