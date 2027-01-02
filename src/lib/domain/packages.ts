import type { StayPackage } from './types';

/**
 * Pacotes de valor fechado em vigor. Dentro do período, a estadia de `minNights` noites
 * ou mais paga o valor do período inteiro (diárias e hóspedes extras), para que ninguém
 * deixe de fechar por sentir que está pagando noites que não vai usar.
 * O valor vem das tarifas cadastradas no painel para as datas do período.
 */
export const STAY_PACKAGES: StayPackage[] = [
  { label: 'Pacote Carnaval 2027', from: '2027-02-05', to: '2027-02-11', minNights: 4 },
  { label: 'Pacote Semana Santa 2027', from: '2027-03-24', to: '2027-03-28', minNights: 3 },
  { label: 'Pacote Proclamação da República 2027', from: '2027-11-12', to: '2027-11-15', minNights: 2 },
  { label: 'Pacote Natal 2027', from: '2027-12-23', to: '2027-12-28', minNights: 3 },
  { label: 'Pacote Réveillon 2028', from: '2027-12-31', to: '2028-01-04', minNights: 3 },
];
