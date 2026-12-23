import type { Quiz } from './storage';

/** Facts per country, one per line. They never name the country itself. */
const FACTS = `
AD|Two princes share the throne: a Spanish bishop and the president of France.|It lies high in the Pyrenees.
AE|This wasn't a country until 1971, when seven small states joined up.|The tallest building in the world stands here.
AF|The Hindu Kush runs through it.|Kite flying and lapis lazuli are both old traditions here.
AG|Locals say it has 365 beaches, one for every day of the year.|Two main islands, and both are in the name.
AL|Cold War leaders dotted this country with concrete bunkers.|Mother Teresa's family came from this people.
AM|It was the first state to make Christianity its religion.|Its national symbol, Mount Ararat, lies across the border in Turkey.
AO|This wasn't an independent country until 1975, when the Portuguese left.|A piece of it is cut off from the rest by another country.
AR|Tango was born here, and in the country across the river.|Its name comes from the Latin word for silver.
AT|Mozart was born in what is now this country.|It has no sea, but plenty of Alps.
AU|It once lost a "war" against emus.|It has more kangaroos than people.
AZ|Natural gas keeps a hillside on fire here.|It lies on the Caspian Sea, and a piece of it is cut off from the rest.
BA|The 1984 Winter Olympics were held in its capital.|Its coast is only about 20 kilometres long.
BB|Rihanna comes from here.|This wasn't a republic until 2021.
BD|This wasn't a country until 1971.|It has one of the longest beaches in the world, and a huge river delta.
BE|Fries were probably invented here, whatever their English name says.|The saxophone was invented by someone from here.
BF|Its name means something like "land of honest people".|Until 1984 it was called Upper Volta.
BG|Much of the world's rose oil comes from a valley here.|Nodding can mean no here, and shaking your head can mean yes.
BH|It is an island country, joined to its neighbour by a long causeway.|Its name means "two seas".
BI|It lies by one of the deepest lakes in the world, Lake Tanganyika.|Its royal drummers are famous.
BJ|Voodoo has its own public holiday here.|Until 1975 it was called Dahomey.
BN|Its sultan has one of the largest palaces in the world.|It shares the island of Borneo with two other countries.
BO|It has a navy, but no coast.|The largest salt flat in the world lies here.
BR|It borders every country on its continent except two.|No other men's team has won more football World Cups.
BS|Pigs swim in the sea at one of its beaches.|Columbus first landed in the Americas somewhere in these islands.
BT|It measures Gross National Happiness.|Television only arrived here in 1999.
BW|It has more elephants than any other country.|Here a river ends in the desert, in the Okavango Delta.
BY|One of the last wild homes of the European bison is on its border with Poland.|This wasn't an independent country until 1991. It lies between Poland and Russia.
BZ|A giant blue hole lies off its coast.|It is the only country in Central America with English as its official language.
CA|It has more lakes than the rest of the world put together, by most counts.|Its border with one neighbour is the longest in the world.
CD|A river it is named after is the deepest in the world.|From 1971 to 1997 it was called Zaire.
CF|Its name tells you exactly where it is.|This wasn't an independent country until 1960. Before that it was called Ubangi-Shari.
CG|Its capital lies right across the river from another capital.|Its capital is named after a French explorer, Brazza.
CH|It has four official languages.|It has enough bunker space for nearly everyone who lives there.
CI|No other country grows more cocoa.|It asks the world to use its French name.
CL|The driest desert outside the poles is here.|It is more than 4,000 kilometres long, but very narrow.
CM|It was German first, then split between France and Britain.|Its name comes from the Portuguese word for shrimps.
CN|It is huge, but it has only one time zone.|Paper, gunpowder and the compass were invented here.
CO|Its name honours Columbus, who never set foot there.|It is the only South American country with coasts on both the Pacific and the Caribbean.
CR|It got rid of its army in 1948.|Its name means "rich coast".
CU|Old American cars from the 1950s still drive around here.|From above it looks a bit like a crocodile, some say.
CV|These islands lie in the Atlantic, far off Senegal.|The singer Cesária Évora came from here.
CY|Aphrodite is said to have risen from the sea here.|Its capital is still divided in two.
CZ|People here drink more beer per head than anyone else.|The word robot was first used in a play from here.
DE|This country was two countries until 1990.|It has hundreds of kinds of bread.
DJ|One of the saltiest lakes in the world is here, far below sea level.|France, the United States, China and Japan all have a military base here.
DK|Lego comes from here.|Its flag is often called the oldest that is still in use.
DM|It has a lake that is almost boiling.|Its name is easily mixed up with that of a larger country in the same sea.
DO|Merengue comes from here.|It shares its island with a country that speaks French and Creole.
DZ|It is the largest country in Africa.|This wasn't an independent country until 1962, after a long war with France.
EC|It is named after a line that you can't see.|Darwin's famous finches live on its islands.
EE|People here have voted online since 2005.|Skype was built here.
EG|Cleopatra ruled here.|One of the Seven Wonders is still standing here.
EH|Most of this area is controlled by the country to its north.|It is one of the emptiest places in the world, on the edge of the Atlantic.
ER|This wasn't an independent country until 1993.|Its capital is full of old Italian buildings, like a petrol station shaped like a plane.
ES|Its national anthem has no official words.|A famous church here has been under construction since 1882.
ET|Its calendar runs about seven years behind most others.|Coffee comes from here originally.
FI|It has about two million saunas, or even more.|The Moomins come from here.
FJ|This country's rugby sevens team won its first Olympic gold medal ever, in 2016.|It has more than 300 islands, and bottled water is a famous export.
FM|Its name means "small islands".|The ruined city of Nan Madol was built here on a coral reef.
FR|It covers twelve time zones, more than any other country.|Its longest land border is with Brazil.
GA|Rainforest covers most of it.|Forest elephants and even hippos walk on its beaches.
GB|It is one of the few countries without a single written constitution.|Its stamps don't say which country they are from.
GD|It is called the Spice Island.|The United States invaded it in 1983.
GE|People have made wine here for about 8,000 years.|Stalin was born here.
GH|This country was called the Gold Coast until 1957.|It has the largest reservoir in the world by area, Lake Volta.
GL|It is the largest island in the world that is not a continent.|Its name promises more colour than you will find there.
GM|It is a narrow strip along a river, and only one country borders it.|It is the smallest country on the African mainland.
GN|This was the first French colony in Africa to say no to France in 1958.|It has huge amounts of bauxite, which aluminium is made from.
GQ|It is the only country in Africa with Spanish as an official language.|It has an island off Cameroon, but most of the country is on the mainland.
GR|No spot here is very far from the sea.|The first modern Olympics were held here in 1896.
GT|Its currency is named after a bird, the quetzal.|The Maya city of Tikal lies in its jungle.
GW|Cashew nuts are by far its main export.|Dozens of its islands form the Bijagós archipelago.
GY|It is the only country in South America with English as its official language.|Kaieteur Falls is here. It is much higher than Niagara.
HN|The first "banana republic" in literature was based on this country.|Its people say that fish sometimes rain from the sky here.
HR|The necktie comes from here.|Dalmatians are named after part of this country.
HT|It became independent in 1804 after enslaved people rose up and won.|It shares its island with a country that speaks Spanish.
HU|The Rubik's Cube was invented here.|Its language is not related to that of any of its neighbours.
ID|It has more than 17,000 islands.|The largest lizards in the world live here.
IE|A harp is its national symbol.|Halloween grew out of an old festival here.
IL|The lowest shore on Earth is on its border.|This wasn't a country until 1948.
IN|Chess probably started here.|Its film industry makes more films than any other.
IQ|The oldest known writing probably comes from here.|Babylon was here.
IR|Until 1935 the rest of the world called it Persia.|It grows most of the world's saffron.
IS|It has no mosquitoes, or hardly any.|Most people here have no family name. They use the name of a parent.
IT|Two other countries lie completely inside it.|The first pizza Margherita was made here.
JM|It sent a bobsleigh team to the Winter Olympics in 1988.|Reggae comes from here.
JO|An ancient city here is carved out of pink rock.|You can float in its lowest lake.
JP|It has millions of vending machines.|It has the oldest royal family still on the throne.
KE|Many of the fastest marathon runners come from here.|The Great Rift Valley runs through it, and zebras graze right next to its capital.
KG|It has one of the largest mountain lakes in the world, and it never freezes.|It has one of the longest poems in the world, about the hero Manas.
KH|The largest religious monument in the world is here.|A river here changes direction every year.
KI|Its islands are spread over all four hemispheres.|It is one of the first countries to see the new year.
KM|A fish that was thought extinct for 66 million years turned up near these islands.|It lies between Mozambique and Madagascar, and has had around twenty coups or attempts.
KN|It is the smallest country in the Americas.|Two islands, and both are in the name.
KP|Its calendar once counted from 1912, the birth year of its founder.|It has one of the largest stadiums in the world, and few tourists.
KR|Babies here were once one year old at birth, by local counting.|Kimchi comes from here, and its pop music is everywhere.
KW|Its currency is worth more than any other in the world.|Its neighbour invaded it in 1990.
KZ|It is the largest country without a coast on an ocean.|People first went to space from here.
LA|It is the only country in Southeast Asia without a coast.|The Plain of Jars is here, full of giant stone jars.
LB|It is famous for its cedar trees, and for hummus.|People have lived in its city of Byblos for thousands of years.
LC|It is named after a woman, which is rare for a country.|It has produced two Nobel Prize winners with fewer than 200,000 people.
LI|It is one of only two countries where you must cross two borders to reach a sea.|Switzerland once invaded it by accident.
LK|Cinnamon comes from this island.|It had the first woman in the world to be elected prime minister.
LR|Freed Americans founded it, and its capital is named after a US president.|Many of the world's ships sail under its flag without ever going there.
LS|It lies completely inside another country.|All of it is more than 1,000 metres above sea level.
LT|Its people love basketball. Some call it their second religion.|It was the first Soviet republic to declare independence, in 1990.
LU|It is the only grand duchy left in the world.|Nearly all public transport here is free.
LV|Its capital is full of Art Nouveau houses.|Blue jeans were invented by a tailor who was born here.
LY|From 1977 to 2011 its flag was plain green.|Most of it is Sahara, and some of the best Roman ruins stand on its coast.
MA|Its blue town, Chefchaouen, is all over travel photos.|The oldest university still running is here, by some counts.
MC|You could fit it inside New York's Central Park.|Formula 1 cars race through its streets.
MD|It has the largest wine cellar in the world.|People here speak Romanian, and it lies next to Romania.
ME|Its name means "black mountain".|This wasn't an independent country again until 2006.
MG|Nearly all wild lemurs live here.|It broke away from India about 88 million years ago.
MH|The first bikini was named after an atoll here.|The United States tested nuclear bombs here in the 1940s and 1950s.
MK|It changed its name in 2019, after a long argument with a neighbour.|One of Europe's oldest lakes, Ohrid, is on its border.
ML|The largest mud building in the world stands here.|Timbuktu is a real place, and it is here.
MM|It has two names in common use. The other one is Burma.|Thousands of temples stand on the plain of Bagan.
MN|It is the emptiest independent country in the world.|Genghis Khan came from here.
MR|One of the longest trains in the world carries iron ore here.|The Eye of the Sahara is here, and you can see it from space.
MT|Its whole population was given a medal for bravery in 1942.|Its stone temples are older than the pyramids.
MU|The dodo lived here and nowhere else.|Just off its coast there seems to be an underwater waterfall.
MV|It is the flattest country in the world.|Its cabinet once held a meeting under water.
MW|Its lake has more kinds of fish than any other lake.|It is called the Warm Heart of Africa.
MX|Chocolate, chillies and tomatoes were on the menu here long before Europe had them.|Its capital was built on a lake, and is slowly sinking.
MY|The world's largest flower grows here, and smells terrible.|Its two halves are separated by the South China Sea.
MZ|Its name probably comes from a sheikh, Musa Bin Bique.|People here speak Portuguese, and it faces Madagascar.
NA|Shipwrecks and whale bones lie along its Skeleton Coast.|It has some of the highest sand dunes in the world, and a strange thin strip in the northeast.
NE|Most of it is Sahara, and a famous dinosaur fossil site is here.|It is named after a river, just like the larger country to its south.
NG|More people live here than in any other African country.|It has the second busiest film industry in the world, by number of films.
NI|Sharks swim in its largest lake.|It is the largest country in Central America.
NL|It has more bicycles than people.|A good part of it lies below sea level.
NO|A penguin in the zoo of Edinburgh holds a rank in this country's army.|It has won more Winter Olympic medals than any other country.
NP|Its clocks are 5 hours and 45 minutes ahead of London in winter.|Eight of the ten highest mountains are here or on its border.
NR|It is the smallest island country in the world.|It got rich from bird droppings, or phosphate, and then ran out.
NZ|Women here were the first in any country to win the vote in national elections.|It was one of the last large pieces of land that people settled.
OM|Its trees give some of the world's best frankincense.|It is the oldest independent country in the Arab world, by many counts.
PA|A famous straw hat carries its name, but comes from Ecuador.|Ships take a shortcut through it.
PE|Thousands of kinds of potato grow here.|Giant drawings in its desert can only be seen well from the air.
PG|People here speak more than 800 languages.|It shares its island with Indonesia.
PH|It is named after a Spanish king.|Its people start Christmas in September.
PK|Most of the world's hand-sewn footballs come from one city here.|This wasn't a country until 1947.
PL|Marie Curie and Chopin were born here.|It disappeared from the map for 123 years.
PS|Bethlehem is here.|Its two parts do not touch each other.
PT|About half of the world's cork comes from here.|It has the oldest border in Europe, by many counts.
PW|It created the first shark sanctuary in the world.|You can swim with harmless jellyfish in a lake here.
PY|It has a navy, but no sea. It uses its rivers.|Most people here speak Guaraní as well as Spanish.
QA|It was the first Arab country to host the football World Cup.|Robots ride the camels in its races.
RO|Bram Stoker put Dracula's castle here.|It has one of the heaviest buildings in the world, its parliament.
RS|A large part of the world's raspberries comes from here.|Nikola Tesla's parents belonged to this people, and his museum is in its capital.
RU|It crosses eleven time zones.|The deepest lake in the world is here.
RW|More than half of the members of its parliament are women.|It is called the land of a thousand hills.
SA|It is the largest country without a single permanent river.|Millions of pilgrims come here every year.
SB|One of the bloodiest battles in the Pacific was fought on its island of Guadalcanal.|Some people here are born with dark skin and blond hair.
SC|The largest seed in the world grows here, and has a cheeky shape.|It has the smallest population of any African country.
SD|It has more pyramids than Egypt.|It was the largest country in Africa until 2011.
SE|Its people switched to driving on the right in one night, in 1967.|A flat-pack furniture shop started here.
SG|You can be fined for selling chewing gum here.|It became a country in 1965 because Malaysia threw it out.
SI|It has the word "love" in its English name.|It has just one island worth the name, in Lake Bled, with a church on it.
SK|Of all countries, it is said to have the most castles per person.|This wasn't a country until 1993, when it split from its western neighbour.
SL|Its name means "lion mountains".|Many people know it for diamonds, and for a film about them.
SM|It says it is the oldest republic in the world.|It once made Abraham Lincoln an honorary citizen.
SN|The Dakar Rally used to finish here.|It almost completely surrounds another country.
SO|It has the longest coast on the African mainland.|It has more camels than any other country, by many counts.
SR|It is the smallest country in South America.|Its people speak Dutch.
SS|This wasn't a country until 2011.|One of the largest swamps in the world, the Sudd, is here.
ST|It is named after a saint and a prince.|These two islands lie almost on the equator, off Gabon.
SV|It was the first country to make Bitcoin an official currency.|It is the smallest country on the Central American mainland.
SY|Its capital is one of the oldest cities people still live in.|A famous ancient city with rows of columns, Palmyra, stands in its desert.
SZ|It changed its name in 2018. Its king announced it.|It is one of the last absolute monarchies, and lies next to Mozambique.
TD|It is named after a lake that has shrunk a lot.|Its capital, N'Djamena, lies right on the border with Cameroon.
TG|On a map it is a thin strip, only about 50 kilometres wide at the coast.|It lies between Ghana and Benin.
TH|No European country ever colonised it.|The full name of its capital is one of the longest place names in the world.
TJ|More than 90 percent of it is mountains.|It once had the tallest flagpole in the world.
TL|This wasn't an independent country until 2002.|Its name says "east" twice, in two languages.
TM|A crater full of gas has burned in its desert for decades.|A former president put up a golden statue of himself that turned with the sun.
TN|Many Star Wars scenes were filmed here, and one of its towns inspired the name Tatooine.|Hannibal and his elephants came from here.
TO|It is the only kingdom left in the Pacific.|Captain Cook called these the Friendly Islands.
TR|Father Christmas, or at least Saint Nicholas, came from here.|Its largest city lies on two continents.
TT|The steel drum was invented here.|The limbo dance comes from here.
TV|It earns a lot of money from its internet ending.|It has fewer than 12,000 people, on nine small islands in the Pacific.
TW|Bubble tea was invented here.|Its garbage trucks play classical music.
TZ|The highest mountain in Africa is here.|Its name combines a mainland and an island group.
UA|The largest plane ever built came from here.|It is the largest country that lies completely in Europe.
UG|About half of the world's mountain gorillas live here.|The Nile leaves Lake Victoria here.
US|It bought its largest state from Russia.|People here have walked on the Moon.
UY|It hosted and won the first football World Cup.|It has about four cows for every person.
UZ|It is one of only two countries where you must cross two borders to reach a sea.|Samarkand, on the old Silk Road, is here.
VA|It has a cash machine with instructions in Latin.|It is the smallest country in the world.
VC|Parts of Pirates of the Caribbean were filmed here.|It is one large island with a string of small ones to its south.
VE|The highest waterfall in the world is here.|Its name may mean "little Venice".
VN|The largest cave in the world is here.|It grows more coffee than any country except Brazil.
VU|Bungee jumping goes back to a ritual here, with vines.|It has a post office under water.
WS|It skipped a whole day in 2011 to change its side of the date line.|The writer of Treasure Island is buried here.
XK|This wasn't a country until 2008, and not every country agrees that it is one.|It is one of the youngest countries in Europe, and it uses the euro without being in the EU.
YE|Mocha coffee is named after a port here.|Dragon blood trees grow on its island of Socotra.
ZA|It has three capitals.|It has eleven spoken official languages, and another country lies inside it.
ZM|It went to the Olympics under one name and left under another, in 1964.|It shares Victoria Falls with its southern neighbour.
ZW|It once had a banknote of 100 trillion dollars.|It has sixteen official languages, and is named after an old stone city.
`;

/** Extra hints for one quiz. They come before the facts. */
const FIRST: Record<Quiz, Record<string, string>> = {
  // About the country, not the flag: a player already sees the flag.
  flags: {
    AD: 'Similar to Liechtenstein: tiny, rich and up in the mountains.',
    AR: 'Similar to Uruguay: tango, steak and mate tea.',
    AT: 'Similar to Switzerland: Alps, skiing and people who speak German.',
    AU: 'Similar to New Zealand, but much larger, drier and hotter.',
    AZ: 'Similar to Turkey: the languages are so close that people can often understand each other.',
    BE: 'Similar to Switzerland: one country, several languages. And both are proud of their chocolate.',
    BH: 'Similar to Qatar: small, rich and in the Persian Gulf.',
    BI: 'Similar to Rwanda, its neighbour: small, hilly and very full.',
    BN: 'Similar to Kuwait: small, rich from oil and ruled by one family.',
    BY: 'Similar to Russia: most people here speak Russian every day.',
    CA: 'Similar to the United States, but colder and with more French.',
    CO: 'Similar to Venezuela: they were once one country, and both love arepas.',
    CY: 'Similar to Greece: most people here speak Greek.',
    CZ: 'Similar to Slovakia: they were one country until 1993.',
    DK: 'Similar to Norway: people there can read this country’s newspapers without a dictionary.',
    DO: 'Similar to Cuba: Spanish, baseball and Caribbean beaches.',
    EE: 'Similar to Finland: saunas, and a language that is close to Finnish.',
    FI: 'Similar to Sweden, its neighbour, but with a completely different language.',
    GM: 'Similar to Senegal, which is all around it. But here the official language is English.',
    HN: 'Similar to El Salvador, its neighbour: Spanish, coffee and pupusas.',
    HR: 'Similar to Serbia: people understand each other, but write in different alphabets.',
    ID: 'Similar to Malaysia: the languages are close, and both claim batik and satay.',
    IE: 'Similar to Scotland: green, rainy, and with its own whiskey and Gaelic.',
    IS: 'Similar to Norway: Vikings from there settled it, and both have fjords.',
    KP: 'Similar to its southern neighbour in language and food, but in almost nothing else.',
    KR: 'Similar to Japan: high-speed trains, comics and very late nights at the office.',
    LA: 'Similar to Thailand: the languages are close, and people in both eat sticky rice.',
    LI: 'Similar to Switzerland: it even uses Swiss francs.',
    LS: 'Similar to Eswatini: a small African kingdom next to South Africa.',
    LT: 'Similar to Latvia: only these two countries still speak a Baltic language.',
    LU: 'Similar to Belgium, its neighbour, but much smaller and richer.',
    LV: 'Similar to Lithuania: only these two countries still speak a Baltic language.',
    MC: 'Similar to Vatican City: so small that you can walk across it.',
    MD: 'Similar to Romania: people speak the same language.',
    MK: 'Similar to Bulgaria: the languages are so close that the two countries argue about it.',
    NL: 'Similar to Belgium: flat, full of bikes, and half of Belgium speaks its language.',
    NO: 'Similar to Sweden, its neighbour, but with more mountains, more fjords and more oil.',
    NZ: 'Similar to Australia, but smaller, greener and without snakes.',
    PS: 'Similar to Jordan: many people in Jordan have family from here.',
    PT: 'Similar to Spain, its only neighbour, but its language is the one of Brazil.',
    QA: 'Similar to Bahrain: small, rich and in the Persian Gulf.',
    RO: 'Similar to Italy in one way: its language also comes from Latin, unlike most of those around it.',
    RS: 'Similar to Croatia: people understand each other, but write in different alphabets.',
    RW: 'Similar to Burundi, its neighbour: small, hilly and very full.',
    SE: 'Similar to Norway, its neighbour, but with fewer mountains and more forest.',
    SK: 'Similar to the Czech Republic: they were one country until 1993.',
    SM: 'Similar to Vatican City: a tiny country inside Italy.',
    SZ: 'Similar to Lesotho: a small African kingdom next to South Africa.',
    TD: 'Similar to Niger, its neighbour: large, hot and mostly desert in the north.',
    TN: 'Similar to Algeria, its neighbour, but much smaller and with far more tourists.',
    TW: 'Similar to China in language, but with elections.',
    UY: 'Similar to Argentina: tango, steak and mate tea.',
    VA: 'Similar to San Marino: a tiny country inside Italy.',
    VE: 'Similar to Colombia: they were once one country, and both love arepas.',
  },
  outlines: {
    CL: 'Think of a chilli pepper, very long and thin.',
    FR: 'People there call their country the Hexagon.',
    HR: 'It is often compared to a boomerang.',
    IT: 'Think of footwear.',
    SO: 'Think of the number seven. It is also called a horn.',
  },
  anthems: {
    BA: 'Nobody sings along: it has no official words.',
    BD: 'The poet Tagore wrote it. He also wrote the anthem of India.',
    CY: 'Similar to the anthem of Greece. In fact, it is the same one.',
    EE: 'Similar to the anthem of Finland. In fact, it is the same tune.',
    FI: 'Similar to the anthem of Estonia. In fact, it is the same tune.',
    FR: 'The Beatles borrowed the start for "All You Need Is Love".',
    GB: 'Similar to the anthem of Liechtenstein. In fact, it is the same tune.',
    GR: 'With all its verses, this is the longest anthem text in the world.',
    IL: 'The melody is much like the one in Smetana’s "The Moldau".',
    IN: 'The poet Tagore wrote it. He also wrote the anthem of Bangladesh.',
    JP: 'It has one of the oldest texts of any anthem, and one of the shortest.',
    LI: 'Similar to the anthem of the United Kingdom. In fact, it is the same tune.',
    NL: 'The first letters of its verses spell a name: Willem van Nassov.',
    SM: 'Nobody sings along: it has no official words.',
    TZ: 'Similar to the anthem of Zambia. In fact, it is the same tune.',
    US: 'The tune comes from an old song of a London gentlemen’s club.',
    XK: 'Nobody sings along: it has no official words.',
    ZA: 'It has five languages, and it changes key halfway.',
    ZM: 'Similar to the anthem of Tanzania. In fact, it is the same tune.',
  },
};

const facts = new Map(FACTS.trim().split('\n').map((line) => {
  const [code, ...rest] = line.split('|');
  return [code, rest] as const;
}));

/** The hints for a country, in the order they are given. */
export function hintsFor(quiz: Quiz, code: string): string[] {
  const first = FIRST[quiz][code];
  return [...(first ? [first] : []), ...(facts.get(code) ?? [])];
}
