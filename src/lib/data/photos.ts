export type PhotoCategory = 'visao_geral' | 'piscina' | 'festas' | 'suites' | 'cozinha';

export interface Photo {
  src: string;
  alt: string;
  categories: PhotoCategory[];
  w: number;
  h: number;
}

export const CATEGORY_LABELS: Record<PhotoCategory | 'todas', string> = {
  todas: 'Todas',
  visao_geral: 'Visão Geral',
  piscina: 'Área Externa / Piscina',
  festas: 'Estrutura de Festas',
  suites: 'Quartos',
  cozinha: 'Cozinha, Sala & Gourmet',
};

export const PHOTOS: Photo[] = [
  { src: '/fotos/vista-aerea.jpg', alt: 'Vista aérea: casa, piscina, deck, campo gramado, ciprestes e muro de pedra', categories: ['visao_geral', 'piscina', 'festas'], w: 2400, h: 1800 },
  { src: '/fotos/fachada-piscina.jpg', alt: 'Fachada da casa com deck de madeira e piscina', categories: ['visao_geral', 'piscina'], w: 3048, h: 1408 },
  { src: '/fotos/visao-geral.jpg', alt: 'Vista do alto: casa, área coberta, piscina e montanhas ao fundo', categories: ['visao_geral'], w: 3048, h: 1408 },
  { src: '/fotos/piscina.jpg', alt: 'Piscina com prainha, deck e ciprestes', categories: ['piscina', 'festas'], w: 1600, h: 1200 },
  { src: '/fotos/espaco-gourmet.jpg', alt: 'Espaço gourmet com churrasqueira, bancada de granito e muro de pedra', categories: ['festas', 'cozinha'], w: 1448, h: 1086 },
  { src: '/fotos/mesas-cadeiras.jpg', alt: 'Mesas e cadeiras para eventos junto à bancada', categories: ['festas', 'cozinha'], w: 1600, h: 1200 },
  { src: '/fotos/campo-futebol.jpg', alt: 'Campo de futebol gramado com gol', categories: ['piscina', 'festas'], w: 3048, h: 1408 },
  { src: '/fotos/cama-elastica.jpg', alt: 'Cama elástica com rede de proteção ao lado da piscina', categories: ['piscina', 'festas'], w: 1600, h: 1200 },
  { src: '/fotos/casinha-arvore.jpg', alt: 'Casinha de madeira com escada e rede de escalada', categories: ['piscina', 'festas'], w: 1600, h: 1200 },
  { src: '/fotos/pebolim.jpg', alt: 'Mesa de pebolim na área coberta', categories: ['festas'], w: 1600, h: 1200 },
  { src: '/fotos/quarto-casal.jpg', alt: 'Quarto com cama queen, ar-condicionado, Smart TV e cortinas blackout', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/quarto-casal-tv.jpg', alt: 'Quarto com cama queen, cama de solteiro, Smart TV e guarda-roupa', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/quarto-beliche-vista.jpg', alt: 'Quarto com beliche, cama auxiliar embaixo e duas camas de solteiro, com janela para os ciprestes e a serra', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/quarto-solteiro-ar.jpg', alt: 'Quarto das camas de solteiro, com ar-condicionado e vista para o campo', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/quarto-solteiro-armario.jpg', alt: 'Quarto das camas de solteiro, com guarda-roupa amplo', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/quarto-infantil.jpg', alt: 'Cantinho com cama de solteiro para as crianças', categories: ['suites'], w: 2000, h: 924 },
  { src: '/fotos/sala-jantar-dia.jpg', alt: 'Sala de jantar integrada à cozinha, com vista para a cidade', categories: ['cozinha', 'visao_geral'], w: 2000, h: 924 },
  { src: '/fotos/cozinha.jpg', alt: 'Cozinha equipada com geladeira, fogão cooktop, micro-ondas e bancada em granito', categories: ['cozinha'], w: 2000, h: 924 },
  { src: '/fotos/suite.jpg', alt: 'Quarto com cama queen, ar-condicionado e janela panorâmica', categories: ['suites'], w: 655, h: 1600 },
  { src: '/fotos/vista-suite.jpg', alt: 'Vista do quarto para os ciprestes e as montanhas de São João del-Rei', categories: ['suites', 'visao_geral'], w: 1600, h: 655 },
];
