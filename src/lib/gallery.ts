import psi from "@/assets/simbolo-psicologia.png.asset.json";
import img_sala from "@/assets/gallery/sala.jpg";
import img_meditacao from "@/assets/gallery/meditacao.jpg";
import img_cha from "@/assets/gallery/cha.jpg";
import img_cantinho from "@/assets/gallery/cantinho.jpg";
import img_consultorio from "@/assets/gallery/consultorio.jpg";
import img_almofadas from "@/assets/gallery/almofadas.jpg";
import img_rede from "@/assets/gallery/rede.jpg";
import img_quarto from "@/assets/gallery/quarto.jpg";
import img_incenso from "@/assets/gallery/incenso.jpg";
import img_yoga from "@/assets/gallery/yoga.jpg";
import img_banho from "@/assets/gallery/banho.jpg";
import img_biblioteca from "@/assets/gallery/biblioteca.jpg";
import img_diario from "@/assets/gallery/diario.jpg";
import img_cabana from "@/assets/gallery/cabana.jpg";
import img_planta from "@/assets/gallery/planta.jpg";
import img_floresta from "@/assets/gallery/floresta.jpg";
import img_lavanda from "@/assets/gallery/lavanda.jpg";
import img_girassois from "@/assets/gallery/girassois.jpg";
import img_cerejeira from "@/assets/gallery/cerejeira.jpg";
import img_bambu from "@/assets/gallery/bambu.jpg";
import img_outono from "@/assets/gallery/outono.jpg";
import img_orvalho from "@/assets/gallery/orvalho.jpg";
import img_jardim_zen from "@/assets/gallery/jardim-zen.jpg";
import img_colinas from "@/assets/gallery/colinas.jpg";
import img_lotus from "@/assets/gallery/lotus.jpg";
import img_flores from "@/assets/gallery/flores.jpg";
import img_suculentas from "@/assets/gallery/suculentas.jpg";
import img_agua from "@/assets/gallery/agua.jpg";
import img_mar from "@/assets/gallery/mar.jpg";
import img_cachoeira from "@/assets/gallery/cachoeira.jpg";
import img_pedras from "@/assets/gallery/pedras.jpg";
import img_chuva from "@/assets/gallery/chuva.jpg";
import img_lago_turquesa from "@/assets/gallery/lago-turquesa.jpg";
import img_barco from "@/assets/gallery/barco.jpg";
import img_pier from "@/assets/gallery/pier.jpg";
import img_fonte from "@/assets/gallery/fonte.jpg";
import img_lago_gelado from "@/assets/gallery/lago-gelado.jpg";
import img_rio from "@/assets/gallery/rio.jpg";
import img_agua_clara from "@/assets/gallery/agua-clara.jpg";
import img_lobo from "@/assets/gallery/lobo.jpg";
import img_cervo from "@/assets/gallery/cervo.jpg";
import img_aguia from "@/assets/gallery/aguia.jpg";
import img_cavalo from "@/assets/gallery/cavalo.jpg";
import img_baleia from "@/assets/gallery/baleia.jpg";
import img_coruja from "@/assets/gallery/coruja.jpg";
import img_cisne from "@/assets/gallery/cisne.jpg";
import img_urso from "@/assets/gallery/urso.jpg";
import img_raposa from "@/assets/gallery/raposa.jpg";
import img_leao from "@/assets/gallery/leao.jpg";
import img_tartaruga from "@/assets/gallery/tartaruga.jpg";
import img_garca from "@/assets/gallery/garca.jpg";
import img_alce from "@/assets/gallery/alce.jpg";
import img_elefante from "@/assets/gallery/elefante.jpg";
import img_golfinhos from "@/assets/gallery/golfinhos.jpg";
import img_lobo_neve from "@/assets/gallery/lobo-neve.jpg";
import img_ceu from "@/assets/gallery/ceu.jpg";
import img_aurora from "@/assets/gallery/aurora.jpg";
import img_nuvens from "@/assets/gallery/nuvens.jpg";
import img_lua from "@/assets/gallery/lua.jpg";
import img_deserto from "@/assets/gallery/deserto.jpg";
import img_montanhas from "@/assets/gallery/montanhas.jpg";
import img_mar_de_nuvens from "@/assets/gallery/mar-de-nuvens.jpg";
import img_arco_iris from "@/assets/gallery/arco-iris.jpg";
import img_neve from "@/assets/gallery/neve.jpg";
import img_por_do_sol from "@/assets/gallery/por-do-sol.jpg";
import img_via_lactea from "@/assets/gallery/via-lactea.jpg";
import img_ceu_manha from "@/assets/gallery/ceu-manha.jpg";
import img_crepusculo from "@/assets/gallery/crepusculo.jpg";
import img_homem_lago from "@/assets/gallery/homem-lago.jpg";
import img_homem_lendo from "@/assets/gallery/homem-lendo.jpg";
import img_homem_floresta from "@/assets/gallery/homem-floresta.jpg";
import img_homem_pesca from "@/assets/gallery/homem-pesca.jpg";
import img_homem_cafe from "@/assets/gallery/homem-cafe.jpg";
import img_homem_estrelas from "@/assets/gallery/homem-estrelas.jpg";
import img_homem_escrevendo from "@/assets/gallery/homem-escrevendo.jpg";

export type GalleryTheme = "espacos" | "natureza" | "agua" | "animais" | "ceu" | "psi";
export type GalleryImage = {
  src: string; w: number; h: number; theme: GalleryTheme; pt: string; en: string;
  /** Left out for this gender (e.g. pink things for men, howling wolves for women). */
  hideFor?: "male" | "female";
};

// Pink pictures are not shown to men; howling wolves are not shown to women.
const PINK = new Set(["flamingos", "cerejeira", "nuvens", "tulipas", "lotus", "entardecer-roxo"]);
const HOWLING_WOLF = new Set(["lobo-lua"]);
const hideFor = (key: string): GalleryImage["hideFor"] =>
  PINK.has(key) ? "male" : HOWLING_WOLF.has(key) ? "female" : undefined;

/** The user's Ψ symbol — always part of the gallery, at a random position. */
export const PSI_IMAGE: GalleryImage = {
  src: psi.url, w: 621, h: 621, theme: "psi", pt: "Símbolo da psicologia (Ψ)", en: "Symbol of psychology (Ψ)",
};

const BASE_LIST: GalleryImage[] = [
  { src: img_sala, w: 768, h: 1024, theme: "espacos", pt: "Sala de terapia aconchegante", en: "Cozy therapy room" },
  { src: img_meditacao, w: 768, h: 960, theme: "espacos", pt: "Meditação diante das montanhas", en: "Meditating before the mountains" },
  { src: img_cha, w: 1024, h: 768, theme: "espacos", pt: "Chá e diário num dia de chuva", en: "Tea and a journal on a rainy day" },
  { src: img_cantinho, w: 1024, h: 768, theme: "espacos", pt: "Cantinho de leitura num dia de chuva", en: "Reading nook on a rainy day" },
  { src: img_consultorio, w: 768, h: 1024, theme: "espacos", pt: "Consultório tranquilo", en: "Calm therapy office" },
  { src: img_almofadas, w: 816, h: 816, theme: "espacos", pt: "Almofadas de meditação e velas", en: "Meditation cushions and candles" },
  { src: img_rede, w: 1024, h: 768, theme: "espacos", pt: "Rede na varanda ao pôr do sol", en: "Hammock on a balcony at sunset" },
  { src: img_quarto, w: 768, h: 1152, theme: "espacos", pt: "Quarto aconchegante à noite", en: "Cozy bedroom at night" },
  { src: img_incenso, w: 768, h: 960, theme: "espacos", pt: "Chá, incenso e bonsai", en: "Tea, incense and bonsai" },
  { src: img_yoga, w: 1024, h: 768, theme: "espacos", pt: "Sala de yoga com vista para o jardim", en: "Yoga room facing a garden" },
  { src: img_banho, w: 816, h: 816, theme: "espacos", pt: "Banho relaxante com velas", en: "Relaxing candlelit bath" },
  { src: img_biblioteca, w: 768, h: 1152, theme: "espacos", pt: "Poltrona numa biblioteca", en: "Armchair in a library" },
  { src: img_diario, w: 768, h: 1024, theme: "espacos", pt: "Escrevendo num diário", en: "Writing in a journal" },
  { src: img_cabana, w: 768, h: 1152, theme: "espacos", pt: "Cabana com vista para a montanha", en: "Cabin with a mountain view" },
  { src: img_planta, w: 816, h: 816, theme: "natureza", pt: "Folhas de planta na luz da manhã", en: "Plant leaves in morning light" },
  { src: img_floresta, w: 768, h: 1152, theme: "natureza", pt: "Riacho tranquilo na floresta", en: "Quiet forest stream" },
  { src: img_lavanda, w: 816, h: 816, theme: "natureza", pt: "Campo de lavanda ao entardecer", en: "Lavender field at golden hour" },
  { src: img_girassois, w: 1024, h: 768, theme: "natureza", pt: "Campo de girassóis", en: "Sunflower field" },
  { src: img_cerejeira, w: 768, h: 1024, theme: "natureza", pt: "Flores de cerejeira", en: "Cherry blossoms" },
  { src: img_bambu, w: 768, h: 1152, theme: "natureza", pt: "Caminho no bambuzal", en: "Bamboo forest path" },
  { src: img_outono, w: 816, h: 816, theme: "natureza", pt: "Trilha de outono com neblina", en: "Misty autumn trail" },
  { src: img_orvalho, w: 768, h: 960, theme: "natureza", pt: "Samambaia com orvalho", en: "Fern with dew drops" },
  { src: img_jardim_zen, w: 1024, h: 768, theme: "natureza", pt: "Jardim zen", en: "Zen garden" },
  { src: img_colinas, w: 1024, h: 768, theme: "natureza", pt: "Colinas verdes e uma árvore", en: "Green hills and a tree" },
  { src: img_lotus, w: 816, h: 816, theme: "natureza", pt: "Flor de lótus no lago", en: "Lotus flower on a pond" },
  { src: img_flores, w: 1024, h: 768, theme: "natureza", pt: "Campo de flores silvestres", en: "Wildflower meadow" },
  { src: img_suculentas, w: 816, h: 816, theme: "natureza", pt: "Suculentas na janela", en: "Succulents on a windowsill" },
  { src: img_agua, w: 1024, h: 768, theme: "agua", pt: "Lago calmo ao pôr do sol", en: "Calm lake at sunset" },
  { src: img_mar, w: 816, h: 816, theme: "agua", pt: "Ondas suaves na praia", en: "Gentle waves on the beach" },
  { src: img_cachoeira, w: 768, h: 1024, theme: "agua", pt: "Cachoeira entre pedras com musgo", en: "Waterfall over mossy rocks" },
  { src: img_pedras, w: 768, h: 1152, theme: "agua", pt: "Pedras equilibradas perto da água", en: "Balanced stones by the water" },
  { src: img_chuva, w: 768, h: 1024, theme: "agua", pt: "Chuva na janela", en: "Rain on the window" },
  { src: img_lago_turquesa, w: 1024, h: 768, theme: "agua", pt: "Lago turquesa nas montanhas", en: "Turquoise mountain lake" },
  { src: img_barco, w: 816, h: 816, theme: "agua", pt: "Barco num rio ao amanhecer", en: "Boat on a river at dawn" },
  { src: img_pier, w: 768, h: 1152, theme: "agua", pt: "Píer num lago com neblina", en: "Pier on a misty lake" },
  { src: img_fonte, w: 768, h: 960, theme: "agua", pt: "Fonte de bambu", en: "Bamboo water fountain" },
  { src: img_lago_gelado, w: 1024, h: 768, theme: "agua", pt: "Lago congelado", en: "Frozen lake" },
  { src: img_rio, w: 816, h: 816, theme: "agua", pt: "Rio calmo num vale", en: "Calm river in a valley" },
  { src: img_agua_clara, w: 768, h: 1024, theme: "agua", pt: "Água cristalina", en: "Crystal clear water" },
  { src: img_lobo, w: 768, h: 1024, theme: "animais", pt: "Lobo numa montanha ao amanhecer", en: "Wolf on a mountain at dawn" },
  { src: img_cervo, w: 1024, h: 768, theme: "animais", pt: "Cervo num campo com neblina", en: "Deer in a misty meadow" },
  { src: img_aguia, w: 816, h: 816, theme: "animais", pt: "Águia sobre montanhas nevadas", en: "Eagle over snowy mountains" },
  { src: img_cavalo, w: 768, h: 1152, theme: "animais", pt: "Cavalo num campo dourado", en: "Horse in a golden field" },
  { src: img_baleia, w: 1024, h: 768, theme: "animais", pt: "Baleia no oceano azul", en: "Whale in the blue ocean" },
  { src: img_coruja, w: 768, h: 960, theme: "animais", pt: "Coruja-das-neves na floresta", en: "Snowy owl in the forest" },
  { src: img_cisne, w: 816, h: 816, theme: "animais", pt: "Cisne num lago ao amanhecer", en: "Swan on a lake at dawn" },
  { src: img_urso, w: 768, h: 1024, theme: "animais", pt: "Urso à beira de um rio no outono", en: "Bear by an autumn river" },
  { src: img_raposa, w: 1024, h: 768, theme: "animais", pt: "Raposa descansando na neve", en: "Fox resting in the snow" },
  { src: img_leao, w: 816, h: 816, theme: "animais", pt: "Leão descansando na savana", en: "Lion resting on the savanna" },
  { src: img_tartaruga, w: 768, h: 1024, theme: "animais", pt: "Tartaruga marinha nos corais", en: "Sea turtle over a reef" },
  { src: img_garca, w: 768, h: 1152, theme: "animais", pt: "Garça num pântano com neblina", en: "Heron in a misty marsh" },
  { src: img_alce, w: 1024, h: 768, theme: "animais", pt: "Alce num lago ao amanhecer", en: "Moose in a lake at dawn" },
  { src: img_elefante, w: 816, h: 816, theme: "animais", pt: "Elefante ao pôr do sol", en: "Elephant at sunset" },
  { src: img_golfinhos, w: 768, h: 1024, theme: "animais", pt: "Golfinhos no mar calmo", en: "Dolphins in a calm sea" },
  { src: img_lobo_neve, w: 768, h: 1152, theme: "animais", pt: "Lobo deitado na neve", en: "Wolf lying in the snow" },
  { src: img_ceu, w: 768, h: 1152, theme: "ceu", pt: "Céu estrelado sobre um lago", en: "Starry sky over a lake" },
  { src: img_aurora, w: 1024, h: 768, theme: "ceu", pt: "Aurora boreal", en: "Northern lights" },
  { src: img_nuvens, w: 768, h: 1024, theme: "ceu", pt: "Nuvens rosadas ao entardecer", en: "Pink clouds at dusk" },
  { src: img_lua, w: 816, h: 816, theme: "ceu", pt: "Lua cheia sobre o mar", en: "Full moon over the sea" },
  { src: img_deserto, w: 768, h: 1152, theme: "ceu", pt: "Dunas ao pôr do sol", en: "Dunes at sunset" },
  { src: img_montanhas, w: 1024, h: 768, theme: "ceu", pt: "Nascer do sol nas montanhas", en: "Sunrise over the mountains" },
  { src: img_mar_de_nuvens, w: 816, h: 816, theme: "ceu", pt: "Mar de nuvens", en: "Sea of clouds" },
  { src: img_arco_iris, w: 768, h: 1024, theme: "ceu", pt: "Arco-íris sobre o vale", en: "Rainbow over a valley" },
  { src: img_neve, w: 768, h: 960, theme: "ceu", pt: "Neve caindo ao anoitecer", en: "Snow falling at twilight" },
  { src: img_por_do_sol, w: 1024, h: 768, theme: "ceu", pt: "Pôr do sol no campo", en: "Sunset over a field" },
  { src: img_via_lactea, w: 768, h: 1152, theme: "ceu", pt: "Via Láctea no deserto", en: "Milky Way over the desert" },
  { src: img_ceu_manha, w: 816, h: 816, theme: "ceu", pt: "Céu azul da manhã", en: "Blue morning sky" },
  { src: img_crepusculo, w: 768, h: 1024, theme: "ceu", pt: "Lua crescente no crepúsculo", en: "Crescent moon at twilight" },
  { src: img_homem_lago, w: 768, h: 1024, theme: "agua", pt: "Homem meditando diante de um lago", en: "Man meditating by a lake" },
  { src: img_homem_lendo, w: 1024, h: 768, theme: "espacos", pt: "Homem lendo num dia de chuva", en: "Man reading on a rainy day" },
  { src: img_homem_floresta, w: 768, h: 1152, theme: "natureza", pt: "Homem caminhando na floresta", en: "Man walking in the forest" },
  { src: img_homem_pesca, w: 816, h: 816, theme: "agua", pt: "Homem pescando ao pôr do sol", en: "Man fishing at sunset" },
  { src: img_homem_cafe, w: 768, h: 1024, theme: "espacos", pt: "Homem tomando café olhando as montanhas", en: "Man with coffee facing the mountains" },
  { src: img_homem_estrelas, w: 1024, h: 768, theme: "ceu", pt: "Homem olhando as estrelas", en: "Man looking at the stars" },
  { src: img_homem_escrevendo, w: 768, h: 960, theme: "espacos", pt: "Homem escrevendo num caderno", en: "Man writing in a notebook" },
];

const BASE_KEYS = new Map<string, string>([
  [img_cerejeira, "cerejeira"],
  [img_nuvens, "nuvens"],
  [img_lotus, "lotus"],
]);
const BASE_POOL: GalleryImage[] = BASE_LIST.map((g) => {
  const hide = hideFor(BASE_KEYS.get(g.src) ?? "");
  return hide ? { ...g, hideFor: hide } : g;
});

// Newer images are loaded automatically from the folder; captions/theme live here.
const EXTRA_INFO: Record<string, [GalleryTheme, number, number, string, string]> = {
  "croissant-dourado": ["espacos", 1024, 1024, "Croissant dourado", "Golden croissant"],
  "morangos-frescos": ["espacos", 1024, 1024, "Morangos frescos", "Fresh strawberries"],
  "chocolate-quente": ["espacos", 1024, 1024, "Chocolate quente", "Hot chocolate"],
  "pao-caseiro": ["espacos", 1024, 1024, "Pão caseiro", "Homemade bread"],
  "sushi-delicado": ["espacos", 1024, 1024, "Sushi delicado", "Delicate sushi"],
  "cafe-latte-arte": ["espacos", 1024, 1024, "Café com arte no leite", "Latte art"],
  "frutas-tropicais": ["espacos", 1024, 1024, "Frutas tropicais", "Tropical fruits"],
  "macarons-pastel": ["espacos", 1024, 1024, "Macarons coloridos", "Pastel macarons"],
  "sopa-quente": ["espacos", 1024, 1024, "Sopa quentinha", "Warm soup"],
  "torta-maca": ["espacos", 1024, 1024, "Torta de maçã", "Apple pie"],
  "sorvete-perfeito": ["espacos", 768, 1024, "Sorvete perfeito", "Perfect ice cream"],
  "queijo-pizza": ["espacos", 1024, 768, "Queijo derretido da pizza", "Melted pizza cheese"],
  "panquecas-mel": ["espacos", 816, 816, "Panquecas com mel", "Pancakes with honey"],
  "bolo-chocolate": ["espacos", 1024, 768, "Petit gâteau de chocolate", "Chocolate lava cake"],
  "acima-nuvens": ["ceu", 1024, 768, "Acima das nuvens", "Above the clouds"],
  "agua-turquesa": ["agua", 816, 816, "Água turquesa", "Turquoise water"],
  "aguia-voo": ["animais", 1024, 768, "Águia em voo", "Eagle in flight"],
  "arvore-solitaria": ["natureza", 768, 1024, "Árvore solitária", "Lone tree"],
  "atelie": ["espacos", 768, 1024, "Ateliê iluminado", "Sunlit art studio"],
  "aurora-lago": ["ceu", 768, 1024, "Aurora boreal no lago", "Northern lights on a lake"],
  "banco-jardim": ["espacos", 1024, 768, "Banco no jardim", "Garden bench"],
  "betulas": ["natureza", 768, 1024, "Bosque de bétulas", "Birch grove"],
  "bisao": ["animais", 1024, 768, "Bisão no campo", "Bison in a field"],
  "cabana-lago": ["espacos", 1024, 768, "Cabana à beira do lago", "Lakeside cabin"],
  "cachoeira-floresta": ["agua", 768, 1024, "Cachoeira na floresta", "Forest waterfall"],
  "cactos": ["natureza", 1024, 768, "Cactos no deserto", "Desert cacti"],
  "cafe-manha": ["espacos", 816, 816, "Café da manhã tranquilo", "Quiet morning coffee"],
  "cama-manha": ["espacos", 1024, 768, "Cama na luz da manhã", "Bed in morning light"],
  "caminho-templo": ["espacos", 768, 1024, "Caminho para o templo", "Temple path"],
  "campo-trigo": ["natureza", 1024, 768, "Campo de trigo", "Wheat field"],
  "canoa": ["agua", 1024, 768, "Canoa no lago", "Canoe on a lake"],
  "capim-vento": ["natureza", 1024, 768, "Capim ao vento", "Grass in the wind"],
  "carpas": ["animais", 816, 816, "Carpas no lago", "Koi in a pond"],
  "cauda-baleia": ["animais", 816, 816, "Cauda de baleia", "Whale tail"],
  "cavalo-praia": ["animais", 1024, 768, "Cavalo na praia", "Horse on the beach"],
  "cavalos-selvagens": ["animais", 1024, 768, "Cavalos selvagens", "Wild horses"],
  "cervo-lago": ["animais", 1024, 768, "Cervo no lago", "Deer by a lake"],
  "cervo-neve": ["animais", 768, 1024, "Cervo na neve", "Deer in the snow"],
  "ceu-inverno": ["ceu", 1024, 768, "Céu de inverno", "Winter sky"],
  "ceu-nublado": ["ceu", 816, 816, "Céu nublado sobre o mar", "Cloudy sky over the sea"],
  "chuva-lago": ["agua", 1024, 768, "Chuva no lago", "Rain on a lake"],
  "cogumelos": ["natureza", 768, 1024, "Cogumelos na floresta", "Forest mushrooms"],
  "corvo": ["animais", 768, 1024, "Corvo", "Raven"],
  "costa-rochosa": ["agua", 1024, 768, "Costa rochosa", "Rocky coast"],
  "cozinha-cha": ["espacos", 816, 816, "Chá na cozinha", "Tea in the kitchen"],
  "entardecer-roxo": ["ceu", 1024, 768, "Entardecer lilás", "Lilac dusk"],
  "escrivaninha": ["espacos", 768, 1024, "Escrivaninha perto da janela", "Desk by the window"],
  "estrelas-cadentes": ["ceu", 1024, 768, "Estrelas cadentes", "Shooting stars"],
  "estrelas-montanha": ["ceu", 768, 1024, "Estrelas sobre as montanhas", "Stars over the mountains"],
  "estufa": ["espacos", 1024, 768, "Estufa cheia de plantas", "Greenhouse full of plants"],
  "falcao": ["animais", 768, 1024, "Falcão", "Falcon"],
  "farol": ["agua", 768, 1024, "Farol", "Lighthouse"],
  "fiorde": ["agua", 1024, 768, "Fiorde", "Fjord"],
  "flamingos": ["animais", 816, 816, "Flamingos", "Flamingos"],
  "floresta-neve": ["natureza", 768, 1024, "Floresta com neve", "Snowy forest"],
  "folhas-outono": ["natureza", 816, 816, "Folhas de outono", "Autumn leaves"],
  "fonte-termal": ["agua", 816, 816, "Fonte termal", "Hot spring"],
  "garca-voo": ["animais", 1024, 768, "Garça em voo", "Heron in flight"],
  "geleira": ["agua", 1024, 768, "Geleira", "Glacier"],
  "girafa": ["animais", 768, 1024, "Girafa ao entardecer", "Giraffe at dusk"],
  "gotas-folha": ["agua", 816, 816, "Gotas numa folha", "Drops on a leaf"],
  "grous": ["animais", 1024, 768, "Grous", "Cranes"],
  "homem-banco-parque": ["natureza", 1024, 768, "Homem lendo no parque", "Man reading in the park"],
  "homem-cachorro": ["animais", 768, 1024, "Homem e cachorro ao pôr do sol", "Man and dog at sunset"],
  "homem-caiaque": ["agua", 1024, 768, "Homem de caiaque no lago", "Man kayaking on a lake"],
  "homem-campo": ["natureza", 1024, 768, "Homem deitado na grama", "Man lying in the grass"],
  "homem-chuva": ["espacos", 768, 1024, "Homem caminhando na chuva", "Man walking in the rain"],
  "homem-fogueira": ["ceu", 816, 816, "Homem junto à fogueira", "Man by a campfire"],
  "homem-jardim": ["natureza", 1024, 768, "Homem regando a horta", "Man watering a garden"],
  "homem-meditando": ["espacos", 816, 816, "Homem meditando", "Man meditating"],
  "homem-montanha": ["ceu", 768, 1024, "Homem no topo da montanha", "Man on a mountain top"],
  "homem-neve": ["natureza", 768, 1024, "Homem na trilha com neve", "Man on a snowy trail"],
  "homem-pier": ["agua", 1024, 768, "Homem no píer ao amanhecer", "Man on a pier at dawn"],
  "homem-praia": ["agua", 1024, 768, "Homem na praia ao pôr do sol", "Man on the beach at sunset"],
  "homem-violao": ["espacos", 816, 816, "Homem tocando violão", "Man playing guitar"],
  "homem-yoga": ["natureza", 768, 1024, "Homem alongando na floresta", "Man stretching in the forest"],
  "hortensias": ["natureza", 816, 816, "Hortênsias", "Hydrangeas"],
  "janela-chuva-noite": ["espacos", 768, 1024, "Janela com chuva à noite", "Rainy window at night"],
  "jardim-japones": ["natureza", 1024, 768, "Jardim japonês", "Japanese garden"],
  "lago-espelho": ["agua", 1024, 768, "Lago espelhado", "Mirror lake"],
  "lago-juncos": ["agua", 816, 816, "Lago com juncos", "Lake with reeds"],
  "lagoa-lirios": ["agua", 816, 816, "Lagoa com lírios", "Pond with lilies"],
  "lareira": ["espacos", 768, 1024, "Lareira acesa", "Crackling fireplace"],
  "leopardo-neves": ["animais", 768, 1024, "Leopardo-das-neves", "Snow leopard"],
  "livros-vela": ["espacos", 816, 816, "Livros e vela", "Books and a candle"],
  "lobo-floresta": ["animais", 768, 1024, "Lobo na floresta", "Wolf in the forest"],
  "lobo-lua": ["animais", 768, 1024, "Lobo sob a lua", "Wolf under the moon"],
  "lua-floresta": ["ceu", 816, 816, "Lua sobre a floresta", "Moon over the forest"],
  "lua-nascente": ["ceu", 1024, 768, "Lua nascendo no mar", "Moonrise over the sea"],
  "manta": ["animais", 816, 816, "Raia-manta", "Manta ray"],
  "mar-aberto": ["agua", 1024, 768, "Mar aberto", "Open sea"],
  "margaridas": ["natureza", 816, 816, "Margaridas", "Daisies"],
  "mesa-cha-jardim": ["espacos", 768, 1024, "Mesa de chá no jardim", "Tea table in the garden"],
  "mulher-campo": ["natureza", 816, 816, "Mulher caminhando no campo", "Woman walking in a meadow"],
  "mulher-cha": ["espacos", 768, 1024, "Mulher tomando chá na varanda", "Woman with tea on the porch"],
  "mulher-escrevendo": ["espacos", 1024, 768, "Mulher escrevendo num diário", "Woman writing in a journal"],
  "mulher-estrelas": ["ceu", 1024, 768, "Mulher olhando as estrelas", "Woman watching the stars"],
  "mulher-jardim": ["natureza", 768, 1024, "Mulher cuidando do jardim", "Woman tending a garden"],
  "mulher-lago": ["agua", 768, 1024, "Mulher diante do lago", "Woman by the lake"],
  "mulher-lendo": ["espacos", 1024, 768, "Mulher lendo num dia de chuva", "Woman reading on a rainy day"],
  "mulher-meditando": ["espacos", 816, 816, "Mulher meditando", "Woman meditating"],
  "mulher-yoga": ["agua", 1024, 768, "Mulher fazendo yoga na praia", "Woman doing yoga on the beach"],
  "musgo": ["natureza", 768, 1024, "Musgo na floresta", "Moss in the forest"],
  "nascer-sol-campo": ["ceu", 1024, 768, "Nascer do sol no campo", "Sunrise over a field"],
  "nuvens-picos": ["ceu", 768, 1024, "Nuvens entre os picos", "Clouds among peaks"],
  "ondas-noite": ["agua", 768, 1024, "Ondas à noite", "Waves at night"],
  "orca": ["animais", 1024, 768, "Orca no mar", "Orca at sea"],
  "orquidea": ["natureza", 768, 1024, "Orquídea", "Orchid"],
  "pelicanos": ["animais", 1024, 768, "Pelicanos", "Pelicans"],
  "penhasco-verde": ["natureza", 1024, 768, "Penhasco verde", "Green cliffs"],
  "poca-reflexo": ["agua", 768, 1024, "Reflexo numa poça", "Reflection in a puddle"],
  "poco-azul": ["agua", 768, 1024, "Poço azul", "Blue pool"],
  "ponte-riacho": ["agua", 1024, 768, "Ponte sobre o riacho", "Bridge over a stream"],
  "prado-montanha": ["natureza", 1024, 768, "Prado na montanha", "Mountain meadow"],
  "praia-amanhecer": ["agua", 1024, 768, "Praia ao amanhecer", "Beach at dawn"],
  "raios-sol": ["ceu", 768, 1024, "Raios de sol", "Sunbeams"],
  "raios-submersos": ["agua", 768, 1024, "Luz debaixo d'água", "Light under water"],
  "rede-praia": ["espacos", 768, 1024, "Rede na praia", "Beach hammock"],
  "riacho-pedras": ["agua", 768, 1024, "Riacho entre pedras", "Stream over stones"],
  "rio-outono": ["agua", 1024, 768, "Rio no outono", "Autumn river"],
  "sala-terapia": ["espacos", 1024, 768, "Sala de terapia", "Therapy room"],
  "samambaias": ["natureza", 816, 816, "Samambaias", "Ferns"],
  "sequoias": ["natureza", 768, 1024, "Sequoias gigantes", "Giant redwoods"],
  "sofa-manta": ["espacos", 1024, 768, "Sofá com manta macia", "Sofa with a soft blanket"],
  "sotao": ["espacos", 1024, 768, "Sótão aconchegante", "Cozy attic"],
  "spa-pedras": ["espacos", 816, 816, "Pedras de spa", "Spa stones"],
  "tatame": ["espacos", 1024, 768, "Sala de tatame", "Tatami room"],
  "terraco-mar": ["espacos", 1024, 768, "Terraço com vista para o mar", "Terrace facing the sea"],
  "tigre": ["animais", 1024, 768, "Tigre descansando", "Resting tiger"],
  "trevo": ["natureza", 816, 816, "Trevos", "Clover"],
  "trilha-pinheiros": ["natureza", 768, 1024, "Trilha entre pinheiros", "Pine forest trail"],
  "tulipas": ["natureza", 1024, 768, "Campo de tulipas", "Tulip field"],
  "urso-polar": ["animais", 1024, 768, "Urso-polar", "Polar bear"],
  "vale-neblina": ["natureza", 1024, 768, "Vale com neblina", "Misty valley"],
  "varanda-plantas": ["espacos", 816, 816, "Varanda com plantas", "Balcony with plants"],
  "via-lactea-lago": ["ceu", 768, 1024, "Via Láctea no lago", "Milky Way over a lake"],
  "vinhedo": ["natureza", 1024, 768, "Vinhedo ao entardecer", "Vineyard at dusk"],
  "vinil": ["espacos", 816, 816, "Vitrola e discos", "Record player and vinyl"],
  // --- batch toward ~500 per gender ---
  "nicho-leitura": ["espacos", 768, 1024, "Cantinho de leitura", "Reading nook"],
  "sala-nordica": ["espacos", 1024, 768, "Sala nórdica tranquila", "Calm Nordic living room"],
  "bule-janela": ["espacos", 816, 816, "Bule de chá na janela", "Teapot by the window"],
  "cabana-inverno": ["espacos", 1024, 768, "Cabana no inverno", "Winter cabin"],
  "sala-bonsai": ["espacos", 1024, 768, "Sala com bonsai", "Room with a bonsai"],
  "caderno-cafe": ["espacos", 816, 816, "Caderno e café", "Notebook and coffee"],
  "patio-oliveira": ["espacos", 1024, 768, "Pátio com oliveira", "Courtyard with an olive tree"],
  "banheira-plantas": ["espacos", 768, 1024, "Banheira entre plantas", "Bathtub among plants"],
  "varanda-montanha": ["espacos", 1024, 768, "Varanda nas montanhas", "Mountain porch"],
  "sala-leitura-antiga": ["espacos", 1024, 768, "Sala de leitura antiga", "Old reading room"],
  "velas-almofadas": ["espacos", 816, 816, "Velas e almofadas", "Candles and cushions"],
  "jardim-inverno": ["espacos", 1024, 768, "Jardim de inverno", "Winter garden"],
  "cerimonia-cha": ["espacos", 1024, 768, "Cerimônia do chá", "Tea ceremony"],
  "banco-janela": ["espacos", 768, 1024, "Banco junto à janela", "Window seat"],
  "cozinha-pao": ["espacos", 1024, 768, "Cozinha com pão fresco", "Kitchen with fresh bread"],
  "lago-pinheiros-aurora": ["agua", 1024, 768, "Lago entre pinheiros ao amanhecer", "Pine lake at dawn"],
  "lince-neve": ["animais", 1024, 768, "Lince na neve", "Lynx in the snow"],
  "renas-tundra": ["animais", 1024, 768, "Renas na tundra", "Reindeer on the tundra"],
  "onca-galho": ["animais", 768, 1024, "Onça descansando no galho", "Jaguar resting on a branch"],
  "capivaras-rio": ["animais", 1024, 768, "Capivaras no rio", "Capybaras by the river"],
  "tubarao-baleia": ["animais", 1024, 768, "Tubarão-baleia", "Whale shark"],
  "raia-manta": ["animais", 816, 816, "Raia-manta", "Manta ray"],
  "pinguins-gelo": ["animais", 1024, 768, "Pinguins no gelo", "Penguins on the ice"],
  "camelo-dunas": ["animais", 1024, 768, "Camelo nas dunas", "Camel on the dunes"],
  "zebras-savana": ["animais", 1024, 768, "Zebras na savana", "Zebras on the savanna"],
  "coruja-neve": ["animais", 768, 1024, "Coruja-das-neves", "Snowy owl"],
  "ibex-montanha": ["animais", 768, 1024, "Íbex na montanha", "Ibex on the mountain"],
  "iaque-planalto": ["animais", 1024, 768, "Iaque no planalto", "Yak on the plateau"],
  "martim-pescador": ["animais", 816, 816, "Martim-pescador", "Kingfisher"],
  "gansos-voo": ["animais", 1024, 768, "Gansos voando sobre o lago", "Geese over the lake"],
  "rinoceronte": ["animais", 1024, 768, "Rinoceronte no capim", "Rhino in the grass"],
  "gorila": ["animais", 768, 1024, "Gorila na floresta", "Gorilla in the forest"],
  "focas-rochas": ["animais", 1024, 768, "Focas nas rochas", "Seals on the rocks"],
  "cardume": ["animais", 816, 816, "Cardume no mar azul", "School of fish"],
  "guepardo": ["animais", 1024, 768, "Guepardo ao nascer do sol", "Cheetah at sunrise"],
  "cegonha": ["animais", 768, 1024, "Cegonha na neblina", "Stork in the mist"],
  "dunas-estrelas": ["ceu", 1024, 768, "Dunas sob as estrelas", "Dunes under the stars"],
  "oasis": ["agua", 1024, 768, "Oásis no deserto", "Desert oasis"],
  "canion-luz": ["natureza", 768, 1024, "Luz dentro do cânion", "Light in the canyon"],
  "terracos-arroz": ["natureza", 1024, 768, "Terraços de arroz na neblina", "Misty rice terraces"],
  "plantacao-cha": ["natureza", 1024, 768, "Plantação de chá", "Tea plantation"],
  "ipe-amarelo": ["natureza", 768, 1024, "Ipê-amarelo florido", "Yellow ipê tree in bloom"],
  "araucarias": ["natureza", 1024, 768, "Araucárias na neblina", "Araucaria trees in the mist"],
  "baobas": ["natureza", 1024, 768, "Avenida de baobás", "Avenue of baobabs"],
  "salar-espelho": ["ceu", 1024, 768, "Salar que espelha o céu", "Salt flat mirroring the sky"],
  "campo-colza": ["natureza", 1024, 768, "Campo amarelo e uma árvore", "Yellow field and a tree"],
  "fardos-feno": ["natureza", 1024, 768, "Fardos de feno ao entardecer", "Hay bales at sunset"],
  "pomar": ["natureza", 816, 816, "Pomar de maçãs verdes", "Green apple orchard"],
  "ponte-pedra": ["agua", 1024, 768, "Ponte de pedra sobre o rio", "Stone bridge over the river"],
  "moinho": ["agua", 1024, 768, "Moinho junto ao canal", "Windmill by the canal"],
  "caminho-musgo": ["natureza", 768, 1024, "Caminho de musgo", "Moss path"],
  "raizes-antigas": ["natureza", 1024, 768, "Raízes de árvore antiga", "Ancient tree roots"],
  "folha-luz": ["natureza", 816, 816, "Folha contra a luz", "Leaf in the light"],
  "dente-leao": ["natureza", 816, 816, "Dente-de-leão com orvalho", "Dandelion with dew"],
  "pedras-equilibrio": ["natureza", 768, 1024, "Pedras equilibradas", "Balanced stones"],
  "monstera": ["espacos", 768, 1024, "Costela-de-adão na janela", "Monstera by the window"],
  "cachoeira-musgo": ["agua", 768, 1024, "Cachoeira com musgo", "Mossy waterfall"],
  "lagoa-cristalina": ["agua", 816, 816, "Lagoa cristalina", "Crystal-clear lagoon"],
  "iceberg": ["agua", 1024, 768, "Iceberg no mar calmo", "Iceberg on a calm sea"],
  "praia-seixos": ["agua", 1024, 768, "Praia de seixos", "Pebble beach"],
  "praia-palmeira": ["agua", 1024, 768, "Praia com palmeira", "Beach with a palm tree"],
  "poca-mare": ["agua", 768, 1024, "Poça de maré ao anoitecer", "Tide pool at dusk"],
  "lago-alpino": ["agua", 1024, 768, "Lago alpino", "Alpine lake"],
  "bolhas-gelo": ["agua", 816, 816, "Bolhas presas no gelo", "Bubbles frozen in ice"],
  "riacho-inverno": ["agua", 1024, 768, "Riacho no inverno", "Winter creek"],
  "veleiro-calmaria": ["agua", 1024, 768, "Veleiro na calmaria", "Sailboat on still water"],
  "lago-outono": ["agua", 1024, 768, "Lago no outono", "Autumn lake"],
  "lua-mar": ["ceu", 768, 1024, "Lua cheia sobre o mar", "Full moon over the sea"],
  "onda-transparente": ["agua", 1024, 768, "Onda transparente", "Clear wave"],
  "delta-rio": ["agua", 816, 816, "Delta de rio visto do alto", "River delta from above"],
  "piscinas-calcario": ["agua", 1024, 768, "Piscinas naturais", "Natural limestone pools"],
  "nuvens-verao": ["ceu", 1024, 768, "Nuvens de verão", "Summer clouds"],
  "aurora-cabana": ["ceu", 1024, 768, "Aurora sobre a cabana", "Northern lights over a cabin"],
  "raios-vale": ["ceu", 768, 1024, "Raios de sol sobre o vale", "Sunbeams over the valley"],
  "rastro-estrelas": ["ceu", 816, 816, "Rastro das estrelas", "Star trails"],
  "colinas-azuis": ["ceu", 1024, 768, "Colinas azuis na neblina", "Blue misty hills"],
  "abrigo-barcos-neblina": ["agua", 768, 1024, "Abrigo de barcos na neblina", "Misty lake boathouse"],
  "aguia-pescadora-estuario": ["animais", 768, 1024, "Águia-pescadora no estuário", "Osprey by the estuary"],
  "anta-rio-floresta": ["animais", 1024, 768, "Anta junto ao rio", "Tapir by a forest river"],
  "atelie-ceramica": ["espacos", 1024, 768, "Ateliê de cerâmica", "Pottery studio"],
  "avenca-janela-luz": ["natureza", 768, 1024, "Avenca na luz da janela", "Maidenhair fern in window light"],
  "banheiro-pedra": ["espacos", 1024, 768, "Banheiro de pedra na luz natural", "Stone bathroom in natural light"],
  "barraca-lago": ["espacos", 1024, 768, "Barraca à beira do lago", "Tent by the lake"],
  "basalto-lago-islandia": ["agua", 1024, 768, "Montanha refletida no lago islandês", "Mountain reflected in an Icelandic lake"],
  "biblioteca-circular": ["espacos", 1024, 768, "Biblioteca circular", "Circular library"],
  "cabana-interior": ["espacos", 1024, 768, "Interior de cabana com lareira", "Cabin interior with a fireplace"],
  "cafe-vazio": ["espacos", 1024, 768, "Café tranquilo", "Quiet café"],
  "canal-vila-jasmim": ["agua", 768, 1024, "Canal entre casas e jasmins", "Village canal with jasmine"],
  "casa-arvore": ["espacos", 768, 1024, "Casa na árvore", "Treehouse"],
  "ceramica-janela-oliveiras": ["espacos", 816, 816, "Cerâmica e oliveiras na janela", "Pottery and olive trees by the window"],
  "chale-alpino": ["espacos", 1024, 768, "Varanda de chalé alpino", "Alpine chalet porch"],
  "claustro": ["espacos", 1024, 768, "Claustro com jardim", "Cloister garden"],
  "cozinha-rustica": ["espacos", 1024, 768, "Cozinha rústica tranquila", "Quiet rustic kitchen"],
  "escritorio-plantas": ["espacos", 1024, 768, "Escrivaninha entre plantas", "Desk among plants"],
  "estufa-limoeiros-luz": ["espacos", 1024, 768, "Estufa de limoeiros", "Sunlit citrus conservatory"],
  "estufa-vitoriana": ["espacos", 768, 1024, "Estufa vitoriana", "Victorian greenhouse"],
  "ginkgo-caminho-dourado": ["natureza", 768, 1024, "Ginkgo dourado junto ao caminho", "Golden ginkgo beside a path"],
  "grou-juncos-lago": ["animais", 768, 1024, "Grou entre juncos no lago", "Crane among lakeside reeds"],
  "homem-desenhando-costa": ["natureza", 1024, 768, "Homem desenhando a costa", "Man sketching the coast"],
  "jabuti-campo-sereno": ["animais", 816, 816, "Jabuti no campo", "Tortoise in a meadow"],
  "jardim-claraboia": ["espacos", 1024, 768, "Jardim sob a claraboia", "Garden under a skylight"],
  "jasmim-branco-janela": ["natureza", 816, 816, "Jasmim branco na janela", "White jasmine by the window"],
  "jumento-oliveira-sombra": ["animais", 1024, 768, "Jumento à sombra da oliveira", "Donkey in olive tree shade"],
  "lava-musgo-islandia": ["natureza", 1024, 768, "Campo de lava coberto de musgo", "Moss-covered lava field"],
  "lencois-lagoas-manha": ["agua", 1024, 768, "Lagoas dos Lençóis Maranhenses", "Lagoons of Lençóis Maranhenses"],
  "lirio-branco-reflexos": ["natureza", 816, 816, "Lírio branco e reflexos", "White water lily and reflections"],
  "lontra-riacho-sereno": ["animais", 768, 1024, "Lontra descansando no riacho", "Otter resting beside a stream"],
  "lua-crescente-campina": ["ceu", 816, 816, "Lua crescente sobre a campina", "Crescent moon over grassland"],
  "luar-lago-abetos": ["ceu", 1024, 768, "Luar no lago entre abetos", "Moonlit lake among spruce trees"],
  "mirante": ["ceu", 1024, 768, "Mirante sobre as nuvens", "Lookout above the clouds"],
  "mulher-ervas-varanda": ["natureza", 768, 1024, "Mulher cuidando de ervas na varanda", "Woman tending balcony herbs"],
  "pantanal-curva-serena": ["agua", 1024, 768, "Curva tranquila do rio no Pantanal", "Quiet river bend in the Pantanal"],
  "pavao-muro-jardim": ["animais", 768, 1024, "Pavão no muro do jardim", "Peacock on a garden wall"],
  "peixe-boi-aguas-claras": ["animais", 1024, 768, "Peixe-boi em águas claras", "Manatee in clear water"],
  "piano-janela-jardim": ["espacos", 1024, 768, "Piano junto à janela do jardim", "Piano by a garden window"],
  "pinheiros-costa-azul": ["natureza", 1024, 768, "Pinheiros sobre a costa azul", "Pines above the blue coast"],
  "quebra-cabeca": ["espacos", 816, 816, "Quebra-cabeça e chá", "Puzzle and tea"],
  "sala-meditacao-bambu": ["espacos", 1024, 768, "Sala de meditação com bambu", "Bamboo meditation room"],
  "sala-piano": ["espacos", 1024, 768, "Sala tranquila com piano", "Quiet piano room"],
  "salgueiro-reflexo-rio": ["agua", 768, 1024, "Salgueiro refletido no rio", "Willow reflected in the river"],
  "samambaia-espiral-orvalho": ["natureza", 816, 816, "Samambaia em espiral com orvalho", "Unfurling fern with dew"],
  "sauna": ["espacos", 1024, 768, "Sauna com vista para o lago", "Sauna with a lake view"],
  "sotao-chuva": ["espacos", 1024, 768, "Sótão num dia de chuva", "Attic on a rainy day"],
  "tear-linho-jardim": ["espacos", 768, 1024, "Tear de linho junto ao jardim", "Linen loom beside the garden"],
  "vale-mongolia-rio": ["agua", 1024, 768, "Rio no vale da Mongólia", "River in a Mongolian valley"],
  "varanda-rede-chuva": ["espacos", 768, 1024, "Rede na varanda durante a chuva", "Porch hammock in the rain"],
  "barco-serra-neblina": ["agua", 1024, 768, "Barco no lago entre montanhas", "Boat on a misty mountain lake"],
  "janela-livro-chuva": ["espacos", 768, 1024, "Livro e chá junto à janela", "Book and tea by the rainy window"],
  "panda-bambu-repouso": ["animais", 1024, 1024, "Panda descansando no bambuzal", "Panda resting among bamboo"],
  "dunas-estrelas-inicio": ["ceu", 1024, 768, "Primeiras estrelas sobre as dunas", "Early stars over the dunes"],
  "gato-janela-chuva": ["animais", 768, 1024, "Gato descansando na janela", "Cat resting by the rainy window"],
  "lago-pedras-alvorada": ["agua", 1024, 768, "Pedras no lago ao amanhecer", "Stones in a lake at dawn"],
  "trilha-musgo-antigo": ["natureza", 768, 1024, "Trilha entre árvores com musgo", "Path among mossy trees"],
  "mesa-cha-ceramica": ["espacos", 1024, 1024, "Chá em cerâmica artesanal", "Handmade ceramic tea set"],
};

const EXTRA_FILES = import.meta.glob<string>("../assets/gallery/*.jpg", { eager: true, import: "default" });
const baseSrcs = new Set(BASE_POOL.map((g) => g.src));
const EXTRA_POOL: GalleryImage[] = Object.entries(EXTRA_FILES)
  .filter(([, src]) => !baseSrcs.has(src))
  .map(([path, src]) => {
    const key = (path.split("/").pop() ?? "").replace(/\.jpg$/, "");
    const [theme, w, h, pt, en] = EXTRA_INFO[key] ?? (["natureza", 1024, 768, "Imagem calma", "Calming image"] as const);
    const hide = hideFor(key);
    return hide ? { src, w, h, theme, pt, en, hideFor: hide } : { src, w, h, theme, pt, en };
  });

/** Every image in the Imgs tab, including the Ψ. */
export const GALLERY_POOL: GalleryImage[] = [...BASE_POOL, ...EXTRA_POOL, PSI_IMAGE];

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const current = a[i];
    const picked = a[j];
    if (current === undefined || picked === undefined) continue;
    [a[i], a[j]] = [picked, current];
  }
  return a;
}

/** Images suited to the person's gender ("female"/"male"; anything else sees all). */
export function galleryFor(gender: string | null | undefined): GalleryImage[] {
  return GALLERY_POOL.filter((g) => !g.hideFor || g.hideFor !== gender);
}

/** All of the person's images in a new random order (the Ψ lands anywhere). */
export function shuffleGallery(gender?: string | null, random: () => number = Math.random): GalleryImage[] {
  return shuffle(galleryFor(gender), random);
}

// Column spans (out of 12) for one row of 3 images: squares and rectangles.
const ROW_PATTERNS = [
  [4, 4, 4],
  [6, 3, 3],
  [3, 3, 6],
  [3, 6, 3],
  [5, 4, 3],
  [3, 4, 5],
];

/** Splits `count` images into rows of 3 (last row may be shorter); each row fills 12 columns. */
export function layoutRows(count: number, random: () => number = Math.random): number[][] {
  const rows: number[][] = [];
  let prev = -1;
  for (let left = count; left > 0; left -= 3) {
    if (left >= 3) {
      let p = Math.floor(random() * ROW_PATTERNS.length);
      if (p === prev) p = (p + 1) % ROW_PATTERNS.length;
      prev = p;
      rows.push(ROW_PATTERNS[p] ?? [4, 4, 4]);
    } else rows.push(left === 2 ? [6, 6] : [12]);
  }
  return rows;
}

/** Themes a buyer of the custom Imgs tab can pick (Ψ always stays). */
export const PICKABLE_THEMES: Exclude<GalleryTheme, "psi">[] = ["espacos", "natureza", "agua", "animais", "ceu"];

/** Keeps only the chosen themes (none chosen = all); the Ψ is always kept. */
export function filterThemes(list: readonly GalleryImage[], themes: readonly string[] | null | undefined): GalleryImage[] {
  if (!themes || themes.length === 0) return [...list];
  // "other:<words>" = the buyer's own theme, matched against each picture's captions/name.
  const words = themes
    .filter((x) => x.startsWith("other:"))
    .flatMap((x) => norm(x.slice(6)).split(/[\s,]+/))
    .filter((w) => w.length >= 3);
  return list.filter(
    (g) =>
      g.theme === "psi" ||
      themes.includes(g.theme) ||
      (words.length > 0 && words.some((w) => norm(`${g.pt} ${g.en} ${g.src}`).includes(w))),
  );
}

const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** The buyer's free-text theme ("Outro"), if any. */
export function otherTheme(themes: readonly string[] | null | undefined): string | null {
  const o = themes?.find((x) => x.startsWith("other:"));
  return o ? o.slice(6) : null;
}
