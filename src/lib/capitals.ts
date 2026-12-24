import type { Country, LatLng } from '../types/game';

export interface Capital {
  city: string;
  country: Country;
  at: LatLng;
}

/**
 * The capitals and where they are, from Wikidata. Where a country has more than one, this
 * is the official or best known one. Left out are Israel and Palestine, whose capital is
 * disputed, and Equatorial Guinea, which is moving its capital.
 */
const CAPITALS = `
AD|Andorra la Vella|42.51|1.52
AE|Abu Dhabi|24.45|54.40
AF|Kabul|34.53|69.17
AG|St. John's|17.12|-61.84
AL|Tirana|41.33|19.82
AM|Yerevan|40.18|44.51
AO|Luanda|-8.81|13.23
AR|Buenos Aires|-34.60|-58.38
AT|Vienna|48.21|16.37
AU|Canberra|-35.29|149.13
AZ|Baku|40.37|49.84
BA|Sarajevo|43.86|18.41
BB|Bridgetown|13.10|-59.62
BD|Dhaka|23.73|90.39
BE|Brussels|50.85|4.35
BF|Ouagadougou|12.37|-1.53
BG|Sofia|42.70|23.32
BH|Manama|26.22|50.58
BI|Gitega|-3.43|29.93
BJ|Porto-Novo|6.48|2.62
BN|Bandar Seri Begawan|4.92|114.92
BO|Sucre|-19.05|-65.26
BR|Brasília|-15.79|-47.88
BS|Nassau|25.08|-77.34
BT|Thimphu|27.47|89.63
BW|Gaborone|-24.66|25.91
BY|Minsk|53.90|27.56
BZ|Belmopan|17.25|-88.77
CA|Ottawa|45.42|-75.69
CD|Kinshasa|-4.32|15.31
CF|Bangui|4.37|18.56
CG|Brazzaville|-4.27|15.27
CH|Bern|46.95|7.45
CI|Yamoussoukro|6.82|-5.27
CL|Santiago|-33.44|-70.65
CM|Yaoundé|3.86|11.52
CN|Beijing|39.90|116.41
CO|Bogotá|4.61|-74.08
CR|San José|9.93|-84.08
CU|Havana|23.14|-82.36
CV|Praia|14.92|-23.51
CY|Nicosia|35.17|33.37
CZ|Prague|50.09|14.42
DE|Berlin|52.52|13.38
DJ|Djibouti|11.60|43.15
DK|Copenhagen|55.68|12.57
DM|Roseau|15.30|-61.38
DO|Santo Domingo|18.46|-69.94
DZ|Algiers|36.78|3.06
EC|Quito|-0.22|-78.51
EE|Tallinn|59.44|24.75
EG|Cairo|30.04|31.24
ER|Asmara|15.33|38.92
ES|Madrid|40.42|-3.70
ET|Addis Ababa|9.04|38.75
FI|Helsinki|60.17|24.94
FJ|Suva|-18.13|178.44
FM|Palikir|6.92|158.19
FR|Paris|48.86|2.35
GA|Libreville|0.41|9.44
GB|London|51.51|-0.13
GD|St. George's|12.05|-61.75
GE|Tbilisi|41.72|44.79
GH|Accra|5.56|-0.20
GM|Banjul|13.45|-16.58
GN|Conakry|9.51|-13.71
GR|Athens|37.98|23.73
GT|Guatemala City|14.64|-90.51
GW|Bissau|11.86|-15.58
GY|Georgetown|6.81|-58.15
HN|Tegucigalpa|14.11|-87.20
HR|Zagreb|45.81|15.98
HT|Port-au-Prince|18.55|-72.34
HU|Budapest|47.50|19.04
ID|Jakarta|-6.18|106.83
IE|Dublin|53.35|-6.26
IN|New Delhi|28.61|77.21
IQ|Baghdad|33.32|44.37
IR|Tehran|35.69|51.39
IS|Reykjavík|64.15|-21.93
IT|Rome|41.89|12.48
JM|Kingston|17.97|-76.79
JO|Amman|31.93|35.93
JP|Tokyo|35.69|139.69
KE|Nairobi|-1.29|36.82
KG|Bishkek|42.87|74.57
KH|Phnom Penh|11.57|104.92
KI|South Tarawa|1.33|172.97
KM|Moroni|-11.70|43.25
KN|Basseterre|17.30|-62.73
KP|Pyongyang|39.02|125.75
KR|Seoul|37.56|126.99
KW|Kuwait City|29.38|47.98
KZ|Astana|51.13|71.43
LA|Vientiane|17.98|102.63
LB|Beirut|33.89|35.51
LC|Castries|14.01|-60.99
LI|Vaduz|47.14|9.52
LK|Sri Jayawardenepura Kotte|6.90|79.92
LR|Monrovia|6.31|-10.80
LS|Maseru|-29.31|27.48
LT|Vilnius|54.69|25.28
LU|Luxembourg|49.61|6.13
LV|Riga|56.95|24.11
LY|Tripoli|32.89|13.19
MA|Rabat|34.02|-6.84
MC|Monaco|43.73|7.42
MD|Chișinău|47.02|28.84
ME|Podgorica|42.44|19.26
MG|Antananarivo|-18.91|47.52
MH|Majuro|7.09|171.38
MK|Skopje|42.00|21.43
ML|Bamako|12.65|-7.99
MM|Naypyidaw|19.75|96.11
MN|Ulaanbaatar|47.92|106.91
MR|Nouakchott|18.09|-15.98
MT|Valletta|35.90|14.51
MU|Port Louis|-20.16|57.50
MV|Malé|4.17|73.51
MW|Lilongwe|-13.99|33.77
MX|Mexico City|19.35|-99.14
MY|Kuala Lumpur|3.15|101.70
MZ|Maputo|-25.97|32.57
NA|Windhoek|-22.57|17.08
NE|Niamey|13.52|2.12
NG|Abuja|9.06|7.49
NI|Managua|12.15|-86.27
NL|Amsterdam|52.37|4.88
NO|Oslo|59.91|10.74
NP|Kathmandu|27.71|85.32
NR|Yaren|-0.55|166.92
NZ|Wellington|-41.29|174.78
OM|Muscat|23.61|58.59
PA|Panama City|8.97|-79.53
PE|Lima|-12.06|-77.04
PG|Port Moresby|-9.48|147.15
PH|Manila|14.60|120.98
PK|Islamabad|33.70|73.04
PL|Warsaw|52.23|21.01
PT|Lisbon|38.71|-9.14
PW|Ngerulmud|7.50|134.62
PY|Asunción|-25.28|-57.63
QA|Doha|25.29|51.53
RO|Bucharest|44.41|26.10
RS|Belgrade|44.82|20.46
RU|Moscow|55.75|37.62
RW|Kigali|-1.95|30.11
SA|Riyadh|24.64|46.72
SB|Honiara|-9.43|159.95
SC|Victoria|-4.62|55.45
SD|Khartoum|15.60|32.53
SE|Stockholm|59.33|18.07
SG|Singapore|1.30|103.80
SI|Ljubljana|46.05|14.51
SK|Bratislava|48.15|17.11
SL|Freetown|8.49|-13.24
SM|San Marino|43.93|12.45
SN|Dakar|14.67|-17.43
SO|Mogadishu|2.04|45.34
SR|Paramaribo|5.87|-55.17
SS|Juba|4.85|31.58
ST|São Tomé|0.34|6.73
SV|San Salvador|13.70|-89.19
SY|Damascus|33.51|36.29
SZ|Mbabane|-26.32|31.13
TD|N'Djamena|12.11|15.05
TG|Lomé|6.13|1.22
TH|Bangkok|13.75|100.52
TJ|Dushanbe|38.57|68.79
TL|Dili|-8.55|125.58
TM|Ashgabat|37.95|58.38
TN|Tunis|36.80|10.18
TO|Nuku’alofa|-21.13|-175.20
TR|Ankara|39.94|32.84
TT|Port of Spain|10.67|-61.52
TV|Funafuti|-8.50|179.12
TW|Taipei|25.04|121.56
TZ|Dodoma|-6.18|35.75
UA|Kyiv|50.45|30.52
UG|Kampala|0.31|32.58
US|Washington, D.C.|38.90|-77.04
UY|Montevideo|-34.91|-56.19
UZ|Tashkent|41.31|69.28
VA|Vatican City|41.90|12.45
VC|Kingstown|13.16|-61.23
VE|Caracas|10.51|-66.91
VN|Hanoi|21.02|105.84
VU|Port Vila|-17.73|168.32
WS|Apia|-13.83|-171.83
XK|Pristina|42.67|21.17
YE|Sanaa|15.35|44.20
ZA|Pretoria|-25.75|28.19
ZM|Lusaka|-15.42|28.28
ZW|Harare|-17.83|31.05
`;

export const capitalsOf = (countries: Map<string, Country>): Capital[] => CAPITALS.trim().split('\n').flatMap((line) => {
  const [code, city, lat, lng] = line.split('|');
  const country = countries.get(code);
  return country ? [{ city, country, at: { lat: Number(lat), lng: Number(lng) } }] : [];
});
