import type { Metadata } from 'next';
import Image from 'next/image';
import type { ReactNode } from 'react';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Guia do hóspede — UaiCasa',
  description: 'Horários, Wi-Fi, como usar a casa, regras e dicas de São João del-Rei para quem está hospedado na UaiCasa.',
  robots: { index: false, follow: false },
};

const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Rua João Paulo II, 2, Colônia do Marçal, São João del-Rei - MG');
const WA_BARBARA = 'https://wa.me/5532988930613';
const WA_RONALDO = 'https://wa.me/5532998507373';

const INDICE: [string, string][] = [
  ['chegada', 'Chegada e saída'],
  ['wifi', 'Wi-Fi'],
  ['chuveiros', 'Chuveiros'],
  ['ar', 'Ar-condicionado'],
  ['som', 'Som e silêncio'],
  ['visitas', 'Visitas e festas'],
  ['lazer', 'Piscina e lazer'],
  ['cuidados', 'Cuidados com a casa'],
  ['saida', 'Antes de ir embora'],
  ['passeios', 'O que fazer'],
  ['instagram', 'Marque a gente'],
  ['contatos', 'Contatos'],
];

const PASSEIOS: [string, string, string][] = [
  ['Maria Fumaça', 'Trem a vapor entre São João del-Rei e Tiradentes, saindo da estação do centro.', 'Não circula todos os dias. Confira dias e horários e compre com antecedência em feriados.'],
  ['Museu Ferroviário', 'Locomotivas e a história da ferrovia, na própria estação.', 'Combina com o passeio de trem.'],
  ['Igreja de São Francisco de Assis', 'Cartão-postal da cidade, com as palmeiras imperiais na frente.', 'Bonita também à noite, iluminada.'],
  ['Catedral de Nossa Senhora do Pilar', 'Interior barroco todo trabalhado em ouro.', 'Fica no centro histórico, perto das outras igrejas.'],
  ['Centro histórico a pé', 'Pontes de pedra, casarões, Igreja do Carmo e a rua das casas tortas.', 'Vá de manhã cedo ou no fim da tarde, com calçado confortável.'],
  ['Serra do Lenheiro', 'Trilhas, mirantes e pinturas rupestres.', 'Vá com guia local, água e protetor solar.'],
  ['Tiradentes', 'Ruas de pedra, Matriz de Santo Antônio, ateliês e restaurantes.', 'Passeio para o dia inteiro. Em feriados, chegue cedo para estacionar.'],
  ['Bichinho', 'Vilarejo de artesanato e comida mineira, depois de Tiradentes.', 'Bom para almoçar e comprar peças de decoração.'],
  ['Resende Costa', 'Cidade do artesanato em tear: tapetes, colchas e redes.', 'Cerca de 40 minutos de carro. Preços bons para compras.'],
];

function Secao({ id, icone, titulo, children }: { id: string; icone: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-areia bg-white p-5 sm:p-7">
      <h2 className="flex items-center gap-3 font-display text-2xl text-serra-escuro">
        <span aria-hidden className="text-2xl">{icone}</span>
        {titulo}
      </h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-tinta">{children}</div>
    </section>
  );
}

function Lista({ itens }: { itens: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {itens.map((i, k) => (
        <li key={k} className="flex gap-2"><span aria-hidden className="text-terra">•</span><span>{i}</span></li>
      ))}
    </ul>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-creme p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-musgo">{rotulo}</p>
      <p className="mt-1 font-display text-xl text-serra-escuro">{children}</p>
    </div>
  );
}

export default function GuiaPage() {
  return (
    <main className="bg-creme">
      <SiteHeader />

      <div className="relative isolate">
        <Image src="/fotos/fachada-piscina.jpg" alt="UaiCasa: a casa e a piscina" fill priority sizes="100vw" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-serra-escuro/70" />
        <div className="mx-auto max-w-3xl px-4 py-14 text-white sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#e08a5f]">Guia do hóspede</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">Seja bem-vindo à UaiCasa</h1>
          <p className="mt-4 max-w-xl text-white/90">
            Tudo o que você precisa para aproveitar a casa com tranquilidade: horários, Wi-Fi, como usar os equipamentos, as regras da casa e o que fazer em São João del-Rei.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <nav aria-label="Seções do guia" className="flex flex-wrap gap-2">
          {INDICE.map(([id, nome]) => (
            <a key={id} href={`#${id}`} className="focus-ring rounded-full border border-areia bg-white px-3 py-1.5 text-sm text-serra-escuro hover:bg-areia">{nome}</a>
          ))}
        </nav>

        <Secao id="chegada" icone="🔑" titulo="Chegada e saída">
          <div className="grid gap-3 sm:grid-cols-2">
            <Dado rotulo="Entrada (check-in)">A partir das 14h</Dado>
            <Dado rotulo="Saída (check-out)">Até as 11h</Dado>
          </div>
          <p>
            <strong>Endereço:</strong> Rua João Paulo II, nº 2, Colônia do Marçal, São João del-Rei/MG.
          </p>
          <a href={MAPS} target="_blank" rel="noopener" className="focus-ring inline-block rounded-xl bg-serra px-5 py-3 font-medium text-white hover:bg-serra-escuro">Abrir no mapa</a>
          <Lista itens={[
            'Recebemos você no portão. Avise pelo WhatsApp o horário previsto de chegada.',
            'Os carros ficam na rua, em frente à casa. O bairro é residencial e tranquilo.',
            'Para sua segurança, há câmeras apenas na área externa.',
          ]} />
        </Secao>

        <Secao id="wifi" icone="📶" titulo="Wi-Fi">
          <div className="grid gap-3 sm:grid-cols-2">
            <Dado rotulo="Rede">UAI CASA</Dado>
            <Dado rotulo="Senha">Enviada pelo WhatsApp na chegada</Dado>
          </div>
        </Secao>

        <Secao id="chuveiros" icone="🚿" titulo="Chuveiros">
          <p>
            A água dos chuveiros é aquecida por energia solar, e cada chuveiro tem dois registros: <strong>o da esquerda é a água quente e o da direita é a fria</strong>.
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Abra primeiro o registro da esquerda e espere alguns segundos até a água quente chegar.</li>
            <li>Abra o da direita aos poucos, até a temperatura ficar agradável.</li>
            <li>Ao terminar, feche bem os dois.</li>
          </ol>
          <p className="rounded-xl bg-creme p-4 text-sm">
            A água sai bem quente nos dias de sol: teste com a mão antes de entrar, principalmente no banho das crianças. Em dias seguidos de chuva ou com a casa cheia, a água quente rende menos, então vale espaçar os banhos.
          </p>
        </Secao>

        <Secao id="ar" icone="❄️" titulo="Ar-condicionado e energia">
          <p>
            Os três quartos têm ar-condicionado. Pedimos que ele fique <strong>desligado sempre que não houver ninguém no quarto</strong> e quando vocês saírem da casa.
          </p>
          <Lista itens={[
            'Use o ar com portas e janelas fechadas: gela mais rápido e gasta menos.',
            'Ao sair para passear, apague as luzes e desligue os ventiladores e a TV.',
            'Se faltar energia ou algum equipamento não funcionar, chame no WhatsApp antes de mexer no quadro de luz.',
          ]} />
        </Secao>

        <Secao id="som" icone="🔇" titulo="Som e silêncio">
          <p>A casa fica em um bairro residencial e muito tranquilo, e queremos manter a boa convivência com os vizinhos.</p>
          <Lista itens={[
            <><strong>Durante o dia:</strong> música em volume moderado, que não passe do terreno da casa.</>,
            <><strong>Das 22h às 8h:</strong> silêncio. Som desligado na área externa e conversa em tom baixo.</>,
            'Caixas de som de grande porte, paredões e som automotivo não são permitidos em nenhum horário.',
          ]} />
        </Secao>

        <Secao id="visitas" icone="👥" titulo="Hóspedes, visitas e festas">
          <p>A reserva vale para o número de pessoas informado, até o máximo de 11 hóspedes, e só essas pessoas podem dormir na casa.</p>
          <dl className="divide-y divide-areia rounded-xl border border-areia">
            {[
              ['Visitas durante o dia', 'Combine antes pelo WhatsApp. Adicional de R$ 70 por visitante, por dia.'],
              ['Limite de pessoas na casa', '20 ao mesmo tempo, somando hóspedes e visitantes. As visitas saem até as 22h.'],
              ['Festa ou confraternização maior', 'Não faz parte da hospedagem. É outro contrato, fechado antes da data.'],
              ['Visitas ou festa sem combinar', 'Cobrança de R$ 200 por pessoa a mais, e a hospedagem pode ser encerrada.'],
            ].map(([t, d]) => (
              <div key={t} className="grid gap-1 p-4 sm:grid-cols-[14rem_1fr] sm:gap-4">
                <dt className="font-semibold text-serra-escuro">{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </Secao>

        <Secao id="lazer" icone="🏊" titulo="Piscina, campo e churrasqueira">
          <h3 className="font-semibold text-serra-escuro">Piscina</h3>
          <Lista itens={[
            'Crianças só entram na água com um adulto por perto, inclusive na prainha.',
            'Nada de vidro na área da piscina: use copos e garrafas de plástico ou lata.',
            'Passe uma ducha antes de entrar, principalmente depois de usar protetor ou bronzeador.',
            'Não há salva-vidas. Evite a piscina depois de beber e não mergulhe de cabeça.',
          ]} />
          <h3 className="font-semibold text-serra-escuro">Campo e área das crianças</h3>
          <Lista itens={[
            'O campo gramado é para jogar descalço ou de tênis. Chuteira de trava estraga a grama.',
            'Cama elástica e casinha de madeira são para crianças, sempre com um adulto olhando.',
          ]} />
          <h3 className="font-semibold text-serra-escuro">Churrasqueira e espaço gourmet</h3>
          <Lista itens={[
            'Carvão, gelo e bebidas ficam por conta dos hóspedes.',
            'Deixe a brasa apagar sozinha e só descarte as cinzas quando estiverem frias.',
            'Ao terminar, limpe a grelha e a pia e recolha o lixo da área.',
          ]} />
        </Secao>

        <Secao id="cuidados" icone="🏡" titulo="Cuidados com a casa">
          <Lista itens={[
            <><strong>Fumar:</strong> somente na área externa. Dentro da casa não é permitido.</>,
            <><strong>Animais:</strong> são bem-vindos. Pedimos que não subam nas camas e sofás, não entrem na piscina e que os donos recolham a sujeira do quintal.</>,
            <><strong>Móveis e roupas de cama:</strong> colchões, travesseiros e cobertores ficam dentro de casa, não vão para a área externa nem para a piscina.</>,
            <><strong>Cozinha:</strong> lave e guarde a louça que usar. Não jogue óleo nem restos de comida na pia.</>,
            <><strong>Banheiros:</strong> papel higiênico e absorventes vão no lixo, não no vaso.</>,
            <><strong>Lixo:</strong> use sacos fechados e as lixeiras da casa. Separar latas e garrafas ajuda bastante.</>,
            <><strong>Portas e portão:</strong> tranque tudo ao sair e à noite.</>,
            <><strong>Quebrou ou estragou alguma coisa?</strong> Acontece. Avise pelo WhatsApp para resolvermos juntos. Danos e itens faltando são cobrados pelo valor de reposição.</>,
          ]} />
        </Secao>

        <Secao id="saida" icone="✅" titulo="Antes de ir embora">
          <p>A saída é até as 11h. A limpeza é por nossa conta; pedimos só estes cuidados:</p>
          <ul className="space-y-2">
            {[
              'Desligar os aparelhos de ar-condicionado, luzes, ventiladores e TV',
              'Fechar bem os registros dos chuveiros e as torneiras',
              'Deixar a louça lavada e a churrasqueira sem restos',
              'Colocar o lixo em sacos fechados nas lixeiras',
              'Fechar janelas e portas',
              'Conferir tomadas, gavetas e armários para não esquecer carregadores e pertences',
              'Avisar pelo WhatsApp na hora da saída e devolver as chaves',
            ].map((i) => (
              <li key={i} className="flex gap-3"><span aria-hidden className="mt-0.5 h-5 w-5 shrink-0 rounded border-2 border-serra" /><span>{i}</span></li>
            ))}
          </ul>
        </Secao>

        <Secao id="passeios" icone="🚂" titulo="O que fazer em São João del-Rei e região">
          <p>
            São João del-Rei é uma das cidades históricas de Minas, conhecida pelas igrejas barrocas, pelos sinos e pela Maria Fumaça. Tiradentes fica a cerca de 20 minutos de carro.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {PASSEIOS.map(([nome, oque, dica]) => (
              <div key={nome} className="rounded-xl bg-creme p-4">
                <h3 className="font-display text-lg text-serra-escuro">{nome}</h3>
                <p className="mt-1 text-sm">{oque}</p>
                <p className="mt-2 text-sm text-musgo"><strong className="text-terra">Dica:</strong> {dica}</p>
              </div>
            ))}
          </div>
          <p>
            Na cidade, vale ouvir os sinos das igrejas, que ainda tocam com toques diferentes para cada ocasião, e conhecer as peças de estanho, tradicionais de São João del-Rei.
          </p>
        </Secao>

        <Secao id="instagram" icone="📸" titulo="Postou? Marque a UaiCasa">
          <p>
            Gravou um vídeo na piscina, no churrasco ou com as crianças no campo? Poste nos stories ou no feed e marque <strong>@uaicasa.sjdr</strong>. A gente adora ver e reposta no nosso perfil.
          </p>
          <a href="https://www.instagram.com/uaicasa.sjdr/" target="_blank" rel="noopener" className="focus-ring inline-block rounded-xl bg-terra px-5 py-3 font-medium text-white hover:opacity-90">Abrir o Instagram da UaiCasa</a>
          <p className="text-sm text-musgo">Dica: marque também a localização "São João del-Rei" para os amigos acharem a casa.</p>
        </Secao>

        <Secao id="contatos" icone="💬" titulo="Contatos">
          <p>Qualquer dúvida ou imprevisto, fale com a gente pelo WhatsApp:</p>
          <a href={WA_BARBARA} target="_blank" rel="noopener" className="focus-ring block rounded-xl bg-serra p-4 text-white hover:bg-serra-escuro">
            <span className="block text-sm text-white/80">Bárbara</span>
            <span className="block font-display text-2xl">(32) 98893-0613</span>
          </a>
          <p>
            Ronaldo: <a href={WA_RONALDO} target="_blank" rel="noopener" className="font-medium text-serra underline">(32) 99850-7373</a>
          </p>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[['SAMU', '192'], ['Bombeiros', '193'], ['Polícia Militar', '190']].map(([n, t]) => (
              <a key={t} href={`tel:${t}`} className="focus-ring rounded-xl border border-areia p-3">
                <span className="block text-xs text-musgo">{n}</span>
                <span className="block font-display text-2xl text-terra">{t}</span>
              </a>
            ))}
          </div>
          <p className="text-sm text-musgo">Pronto-socorro mais conhecido da cidade: Santa Casa da Misericórdia de São João del-Rei.</p>
        </Secao>

        <p className="py-6 text-center font-display text-xl text-serra-escuro">Boa estadia. Uai, vai ser bão demais!</p>
      </div>
    </main>
  );
}
