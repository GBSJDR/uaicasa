import type { StayPackage } from './types';

/**
 * Pacotes de valor fechado em vigor. Dentro do período, a estadia de `minNights` noites
 * ou mais paga o valor do período inteiro (diárias e hóspedes extras), para que ninguém
 * deixe de fechar por sentir que está pagando noites que não vai usar.
 * O valor vem das tarifas cadastradas no painel para as datas do período.
 */
export const STAY_PACKAGES: StayPackage[] = [
  { label: 'Pacote Carnaval 2027', from: '2027-02-05', to: '2027-02-11', minNights: 4 },
];
