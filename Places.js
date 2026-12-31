const places = [
  // Getty Thesaurus of Geographic Names: https://vocab.getty.edu/page/tgn/7008131
  ["Essex", "エセックス", "Essex", "イングランド", 51.5833, 0.5500],
  // Canadian Geographical Names Database: https://geonames.nrcan.gc.ca/search-place-names/unique?id=FECLJ
  ["OnamanLake", "オナマン湖", "Onaman Lake", "カナダ", 50.007834, -87.448517],
  // City of Overath, town hall coordinates: https://www.overath.de/freizeit-kultur/stadtportrait-stadtgeschichte/jahresstatistik-2024.pdf
  ["Overath", "オフェラート", "Overath", "ドイツ", 50.934333, 7.282667],
  // Tamana agricultural settlement: https://geoshape.ex.nii.ac.jp/ma/resource/43/4320606005.html
  // Representative point: https://mapcarta.com/ja/34895224
  ["Kitosako", "亀頭迫", "Kitōsako", "熊本県", 32.92320, 130.57807],
  // UK PCGN Tunisia Toponymic Factfile: https://assets.publishing.service.gov.uk/media/68b996eb11b4ded2da19fe35/Tunisia_toponymic_factfile.pdf
  ["Siliana", "シリアナ", "Siliana", "チュニジア", 36.085000, 9.370833],
  // TUM inland waters database: https://repo.dgfi.tum.de/en/39575/
  ["JingpoLake", "チンポー湖", "Jingpo Lake", "中国", 43.785, 128.9003],
  // Ministry of the Environment, Japan: https://www.env.go.jp/nature/dobutsu/bird_flu/migratory/ap_wr_transit/site_gaiyo/230_manko.html
  ["Manko", "漫湖", "Manko", "沖縄", 26.1961, 127.6843],
  // Museum of New Zealand Te Papa Tongarewa: https://collections.tepapa.govt.nz/place/2001103
  ["Erromango", "エロマンガ島", "Erromango Island", "バヌアツ", -18.75, 169.083],
  // WorldCat Entities: https://entities.oclc.org/worldcat/entity/E39PBJfRF83PbBfrQVQgKfdmh3.html
  ["Scheveningen", "スケベニンゲン", "Scheveningen", "オランダ", 52.10461, 4.27557],
  // Kintamani weather station in the highlands: https://poshujan.signal.id/webgis/detail/20
  ["Kintamani", "キンタマーニ高原", "Kintamani Highlands", "インドネシア", -8.239778, 115.330397],
  // Canadian Geographical Names Database: https://geonames.nrcan.gc.ca/search-place-names/unique?id=IACKC
  ["MountAssiniboine", "アシニボイン山", "Mount Assiniboine", "カナダ", 50.8697222, -115.6511111],
  // USGS GNIS, City of Onalaska, Texas: https://edits.nationalmap.gov/apps/gaz-domestic/public/search/names/2411321
  ["Onalaska", "オナラスカ", "Onalaska", "アメリカ合衆国", 30.820979, -95.1110637],
  // GeoNames: https://www.geonames.org/300808
  ["Silifke", "シリフケ", "Silifke", "トルコ", 36.37778, 33.93444],
  // National Land Numerical Information, river point near Sumata Gorge: https://geoshape.ex.nii.ac.jp/river/resource/850503/8505030057/
  ["SumataRiver", "寸又川", "Sumata River", "静岡県", 35.18256417, 138.12584028],
  // Hradec nad Moravicí municipal tourist information: https://www.ichradec.cz/objevuj-hradec/tipy-na-vylet-1/hlucinske-jezero-1664cs.html
  ["HlucinLake", "フルチーン湖", "Hlučínské jezero", "チェコ", 49.889611, 18.175528],
  // Hlučín town coordinates and official municipal record: https://en.wikipedia.org/wiki/Hlu%C4%8D%C3%ADn and https://portal.gov.cz/organy-verejne-moci-interni/mesto-hlucin-7201
  ["Hlucin", "フルチーン", "Hlučín", "チェコ", 49.89667, 18.19306],
  // USGS GNIS, Boyne City, Michigan: https://edits.nationalmap.gov/apps/gaz-domestic/public/summary/621829
  ["BoyneCity", "ボインシティ", "Boyne City", "アメリカ合衆国", 45.2147306, -85.0147752],
  // Grove City Thoroughfare Map and the linked Google Maps pin: https://www.grovecityohio.gov/DocumentCenter/View/258/Grove-City-Thoroughfare-Map-PDF and https://www.buzzfeed.com/jp/keijiroabe/hazukasichimei
  ["ChinquoStreet", "チンコ・ストリート", "Chinquo St, Grove City, OH", "アメリカ合衆国", 39.9032334, -83.0698587],
  // GeoNames populated place: https://www.geonames.org/2476853/tichi.html
  ["Tichi", "チチ", "Tichi", "アルジェリア", 36.66667, 5.16667],
  // National Parks and Wildlife Service, River Boyne SAC reference coordinates: https://www.npws.ie/protected-sites/sac/002299
  ["RiverBoyne", "ボイン川", "River Boyne", "アイルランド", 53.676, -6.73749],
].map(([id, name, roman, region, latitude, longitude]) => ({ id, name, roman, region, latitude, longitude }));
