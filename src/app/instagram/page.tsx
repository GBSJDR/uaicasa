import type { Metadata } from 'next';
import CopyButton from './CopyButton';

export const metadata: Metadata = { title: 'Kit Instagram — UaiCasa', robots: { index: false, follow: false } };

const BIO = `🏡 Casa com piscina em São João del-Rei
🛏️ Temporada até 12 pessoas • 🎉 Festas até 80
👇 Veja as datas livres e reserve`;

const HASH = '#SãoJoãodelRei #SJDR #Tiradentes #CidadesHistóricas #MinasGerais #TurismoMG #CasaDeTemporada #CasaComPiscina #EspaçoParaFestas #FériasEmFamília';

const POSTS: { title: string; files: string[]; caption: string; tip?: string }[] = [
  {
    title: 'Post 1 — Boas-vindas (fixar no perfil)', files: ['01-boas-vindas.jpg'], tip: 'Depois de postar: toque nos 3 pontinhos do post → Fixar no perfil.',
    caption: `Uai, sejam bem-vindos à UaiCasa! 🏡

Uma casa ampla em São João del-Rei, num bairro residencial e tranquilo, com piscina, espaço gourmet com churrasqueira, campo gramado e vista pra serra.

🛏️ Hospedagem para até 12 pessoas
🎉 Festas e eventos para até 80 convidados

Veja as datas livres e reserve pelo link da bio 👆
💬 WhatsApp (32) 98893-0613

#UaiCasa #SãoJoãodelRei #CasaDeTemporada #MinasGerais`,
  },
  {
    title: 'Post 2 — Área externa', files: [1, 2, 3, 4, 5].map((i) => `02-area-externa-${i}.jpg`),
    caption: `Piscina, deck pra tomar sol, espaço gourmet e um campo gramado pra pelada. ☀️⚽
Tudo isso num terreno murado, cercado de ciprestes, com a serra ao fundo.

Arrasta pro lado e vem conhecer 👉

📍 Colônia do Marçal • São João del-Rei/MG
🔗 Reservas pelo link da bio

#UaiCasa #SãoJoãodelRei #CasaComPiscina #FériasEmMinas #Tiradentes`,
  },
  {
    title: 'Post 3 — Quartos', files: [1, 2, 3, 4, 5, 6].map((i) => `03-quartos-${i}.jpg`),
    caption: `Hora de descansar 😴
Quartos com ar-condicionado, Smart TV, cortinas blackout e janelas com vista pros ciprestes e as montanhas.
Tem lugar pra família toda — até 12 hóspedes.

🔗 Datas livres no link da bio

#UaiCasa #CasaDeTemporada #SãoJoãodelRei #ViagemEmFamília`,
  },
  {
    title: 'Post 4 — Cozinha e sala', files: [1, 2, 3, 4].map((i) => `04-cozinha-sala-${i}.jpg`),
    caption: `Cozinha completa, sala de jantar e um espaço gourmet com churrasqueira e bancada em granito. 🍖
Perfeito pro almoço de domingo, o churrasco com os amigos ou aquele café mineiro com calma.

#UaiCasa #EspaçoGourmet #ChurrasNaPiscina #SãoJoãodelRei`,
  },
  {
    title: 'Post 5 — Festas', files: [1, 2, 3, 4, 5].map((i) => `05-festas-${i}.jpg`),
    caption: `Aniversário, confraternização, chá revelação… a festa é sua, o espaço é nosso! 🎉
Área coberta com muro de pedra e luzinhas, churrasqueira, mesas e cadeiras, piscina e área kids.

Até 80 convidados • das 10h às 22h
💬 Orçamento pelo WhatsApp (32) 98893-0613 ou pelo link da bio

#UaiCasa #EspaçoParaFestas #FestaEmSJDR #SãoJoãodelRei #Aniversário`,
  },
  {
    title: 'Post 6 — Crianças', files: [1, 2, 3, 4, 5].map((i) => `06-criancas-${i}.jpg`),
    caption: `Criança feliz é criança cansada no fim do dia 😄
Cama elástica, casinha de madeira com rede de escalada, campo de futebol, pebolim e piscina com prainha.

(Crianças sempre com um adulto por perto, combinado? 😉)

#UaiCasa #ViagemComCrianças #FériasEmFamília #SãoJoãodelRei`,
  },
];

const DATAS: { title: string; feed: string; story: string; when: string; caption: string }[] = [
  {
    title: '🎄 Natal 2026', feed: 'natal-feed.jpg', story: 'natal-story.jpg', when: 'Postar já (as datas são daqui a poucos dias) e repetir nos stories todo dia até o dia 22.',
    caption: `🎄 Ainda dá tempo de passar o Natal em família!

A UaiCasa está livre de 23 a 28 de dezembro: ceia no espaço gourmet com churrasqueira, piscina pras crianças e a casa toda só pra vocês, com vista pra serra de São João del-Rei. ✨

📅 Entre 23 e 28/12 • mínimo de 3 noites
👥 Até 12 pessoas • quartos com ar-condicionado

Reserve pelo link da bio ou chama no WhatsApp 👇
💬 (32) 98893-0613

#Natal2026 #NatalEmFamília #SãoJoãodelRei #UaiCasa #CasaDeTemporada #MinasGerais`,
  },
  {
    title: '🎭 Carnaval 2027', feed: 'carnaval-feed.jpg', story: 'carnaval-story.jpg', when: 'Postar já e repetir nos stories toda semana até o fim de janeiro.',
    caption: `🎭 Carnaval 2027 em São João del-Rei!

Curta os bloquinhos da cidade e volte pra casa com piscina, churrasqueira e a turma toda junta. 🏡

📅 Pacote de 5 a 11 de fevereiro (6 noites)
👥 Até 12 pessoas
🍖 Espaço gourmet • ⚽ Campo gramado • 🤸 Área kids

Datas limitadas — garanta a sua pelo link da bio 👆
💬 WhatsApp (32) 98893-0613

#CarnavalSJDR #Carnaval2027 #SãoJoãodelRei #UaiCasa #CasaComPiscina #CarnavalEmMinas`,
  },
  {
    title: '✝️ Semana Santa 2027', feed: 'semana-santa-feed.jpg', story: 'semana-santa-story.jpg', when: 'Postar em janeiro e repetir nos stories até meados de março.',
    caption: `✝️ Semana Santa 2027 em São João del-Rei

A Semana Santa de São João del-Rei é uma das celebrações mais tradicionais de Minas: procissões, música sacra e o toque dos sinos das igrejas históricas.

Depois das celebrações, descanse numa casa ampla e tranquila, com vista pra serra e espaço pra família toda. 🙏

📅 Pacote de 24 a 28 de março (4 noites)
👥 Até 12 pessoas • quartos com ar-condicionado
🏊 Piscina e espaço gourmet

Reserve pelo link da bio 👆
💬 WhatsApp (32) 98893-0613

#SemanaSantaSJDR #SemanaSanta2027 #SãoJoãodelRei #CidadesHistóricas #UaiCasa #MinasGerais`,
  },
];

const HIGHLIGHTS = [
  ['casa', 'A casa', 'fachada, vista aérea e sala (fotos do Post 2 e 4)'],
  ['quartos', 'Quartos', 'fotos do Post 3'],
  ['festas', 'Festas', 'fotos do Post 5'],
  ['lazer', 'Lazer', 'fotos do Post 6'],
  ['reservar', 'Reservar', 'imagem de stories abaixo + figurinha de link uaicasa.com.br'],
];

const img = (f: string) => `/instagram/${f}`;

function Photo({ f, w = 'w-40' }: { f: string; w?: string }) {
  return (
    <a href={img(f)} download className={`${w} shrink-0`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img(f)} alt="" loading="lazy" className="w-full rounded-xl ring-1 ring-areia" />
      <span className="mt-1 block text-center text-[11px] text-musgo">⬇ salvar</span>
    </a>
  );
}

export default function InstagramKit() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-terra">Uso interno</p>
        <h1 className="font-display text-3xl text-serra-escuro">Kit Instagram @uaicasa.sjdr</h1>
        <p className="mt-2 text-sm text-musgo">
          No celular: toque em <strong>⬇ salvar</strong> embaixo de cada foto (ou segure o dedo na foto → “Salvar imagem”).
          As fotos vão para a galeria; depois é só postar e colar a legenda.
        </p>
      </header>

      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-areia">
        <h2 className="font-display text-xl">1. Perfil</h2>
        <div className="flex items-center gap-4">
          <Photo f="foto-de-perfil.png" w="w-24" />
          <div className="text-sm text-musgo">
            <p><strong>Foto de perfil</strong></p>
            <p>Nome: <strong>UaiCasa • São João del-Rei</strong></p>
            <p>Link: <strong>uaicasa.com.br</strong></p>
            <p>Conta profissional → “Casa de temporada”</p>
          </div>
        </div>
        <pre className="whitespace-pre-wrap rounded-xl bg-creme p-3 font-sans text-sm">{BIO}</pre>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={BIO} label="Copiar bio" />
          <CopyButton text="https://uaicasa.com.br" label="Copiar link" />
        </div>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-areia">
        <h2 className="font-display text-xl">2. Destaques</h2>
        <p className="text-sm text-musgo">Poste as fotos como story → toque em <strong>Destacar</strong> → “Editar capa” → escolha a capa.</p>
        <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
          {HIGHLIGHTS.map(([k, name, what]) => (
            <div key={k} className="w-28 shrink-0 text-center">
              <Photo f={`destaque-${k}.png`} w="w-28" />
              <p className="text-sm font-semibold">{name}</p>
              <p className="text-[11px] text-musgo">{what}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Photo f="story-divulgacao.jpg" w="w-24" />
          <p className="text-sm text-musgo">Imagem para <strong>stories</strong> e para o destaque “Reservar”.</p>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="font-display text-xl">⭐ Datas especiais</h2>
        {DATAS.map((d) => (
          <article key={d.title} className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-areia">
            <h3 className="font-semibold">{d.title}</h3>
            <p className="text-xs text-musgo">{d.when} Nos stories, use a figurinha “Link” com uaicasa.com.br.</p>
            <div className="flex gap-3">
              <div className="w-1/2"><p className="mb-1 text-xs font-semibold text-musgo">Feed</p><Photo f={d.feed} w="w-full" /></div>
              <div className="w-1/2"><p className="mb-1 text-xs font-semibold text-musgo">Stories</p><Photo f={d.story} w="w-full" /></div>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-creme p-3 font-sans text-sm">{d.caption}</pre>
            <CopyButton text={d.caption} label="Copiar legenda" />
          </article>
        ))}
      </section>

      <section className="space-y-6">
        <h2 className="font-display text-xl">3. Posts (1 por dia, nesta ordem)</h2>
        {POSTS.map((p) => (
          <article key={p.title} className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-areia">
            <h3 className="font-semibold">{p.title}</h3>
            {p.files.length > 1 && <p className="text-xs text-musgo">Carrossel: no Instagram, toque em “Selecionar vários” e escolha as fotos nesta ordem.</p>}
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
              {p.files.map((f) => <Photo key={f} f={f} />)}
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-creme p-3 font-sans text-sm">{p.caption}</pre>
            <CopyButton text={p.caption} label="Copiar legenda" />
            {p.tip && <p className="text-xs text-musgo">💡 {p.tip}</p>}
          </article>
        ))}
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-areia">
        <h2 className="font-display text-xl">4. Hashtags extras</h2>
        <p className="text-sm text-musgo">Use 5 a 8 por post, alternando.</p>
        <pre className="whitespace-pre-wrap rounded-xl bg-creme p-3 font-sans text-sm">{HASH}</pre>
        <CopyButton text={HASH} label="Copiar hashtags" />
      </section>

      <section className="rounded-2xl bg-white p-5 text-sm text-musgo ring-1 ring-areia">
        <h2 className="font-display text-xl text-tinta">5. Rotina</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>2 a 3 posts por semana no feed.</li>
          <li>Stories com datas livres próximas, com figurinha de link para uaicasa.com.br.</li>
          <li>Reels com o vídeo do drone: <a className="text-serra underline" href="/video/tour-drone.mp4" download>⬇ baixar vídeo</a>.</li>
          <li>Responder mensagens rápido e mandar para o site ou o WhatsApp.</li>
        </ul>
      </section>
    </main>
  );
}
