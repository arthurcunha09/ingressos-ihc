/* =====================================================================
   data.js — dados FALSOS e COMUNS: os eventos que todos os casos de uso usam.
   As datas são relativas a hoje (App.util.dataRelativa), para que o evento
   "de hoje" e os ingressos continuem coerentes em qualquer dia.

   Dados próprios de um caso de uso ficam em arquivo separado
   (ex.: js/data-cu6.js, js/data-cu3.js), em App.dados.<algo>.
   Se precisar de um campo novo nos eventos, combine com o grupo.

   Situações de teste:
   - evento 2: meia-entrada esgotada (inteira disponível)
   - evento 5: totalmente esgotado
   - evento 99: não existe — simula falha de carregamento (R2.3)
   ===================================================================== */

App.dados.eventos = [
  {
    id: 1,
    nome: 'Festival Rock na Serra',
    categoria: 'Show',
    data: App.util.dataRelativa(0),
    horario: '20:00',
    abertura: '18:30',
    local: 'Arena Itacolomi',
    endereco: 'Rua dos Inconfidentes, 1200 — Bauxita, Ouro Preto/MG',
    classificacao: '16 anos',
    duracao: 'cerca de 4 horas',
    imagem: 'img/evento-1.svg',
    imagemAlt: 'Palco iluminado com refletores roxos e plateia',
    descricao: 'Quatro bandas mineiras dividem o palco ao ar livre em uma noite de rock autoral, com área de alimentação e espaço acessível perto do palco.',
    atracoes: [
      { nome: 'Os Inconfidentes Elétricos', detalhe: 'Banda principal · 22:30' },
      { nome: 'Pedra Sabão', detalhe: '21:15' },
      { nome: 'Lua de Minério', detalhe: '20:15' },
      { nome: 'DJ Chico Rei', detalhe: 'Abertura · 18:30' }
    ],
    ingressos: {
      inteira: { preco: 120, disponivel: 85 },
      meia: { preco: 60, disponivel: 40 }
    }
  },
  {
    id: 2,
    nome: 'A Comédia dos Inventores',
    categoria: 'Teatro',
    data: App.util.dataRelativa(5),
    horario: '19:30',
    abertura: '19:00',
    local: 'Teatro Vila Rica',
    endereco: 'Rua Brigadeiro Musqueira, 85 — Centro, Ouro Preto/MG',
    classificacao: '12 anos',
    duracao: '1 h 40 min',
    imagem: 'img/evento-2.svg',
    imagemAlt: 'Cortina vermelha de teatro aberta sobre um palco',
    descricao: 'Comédia sobre dois irmãos que tentam patentear invenções malucas na Vila Rica do século XVIII. Montagem do grupo Trupe do Largo, com música ao vivo.',
    atracoes: [
      { nome: 'Trupe do Largo', detalhe: 'Companhia de teatro' },
      { nome: 'Quarteto Barroco', detalhe: 'Música ao vivo' }
    ],
    ingressos: {
      inteira: { preco: 80, disponivel: 32 },
      meia: { preco: 40, disponivel: 0 }       // meia-entrada esgotada
    }
  },
  {
    id: 3,
    nome: 'Circo Estrela do Sul',
    categoria: 'Circo',
    data: App.util.dataRelativa(9),
    horario: '16:00',
    abertura: '15:15',
    local: 'Lona da Praça da Estação',
    endereco: 'Praça Cesário Alvim, s/n — Barra, Ouro Preto/MG',
    classificacao: 'Livre',
    duracao: '2 horas (com intervalo)',
    imagem: 'img/evento-3.svg',
    imagemAlt: 'Tenda de circo listrada sob um céu estrelado',
    descricao: 'Espetáculo para toda a família com acrobatas, malabaristas e palhaços. Não há apresentações com animais.',
    atracoes: [
      { nome: 'Irmãs Voadoras', detalhe: 'Trapézio' },
      { nome: 'Palhaço Pipoca', detalhe: 'Comédia' },
      { nome: 'Globo da Morte', detalhe: 'Motociclistas' },
      { nome: 'Malabares de Fogo', detalhe: 'Encerramento' }
    ],
    ingressos: {
      inteira: { preco: 70, disponivel: 120 },
      meia: { preco: 35, disponivel: 64 }
    }
  },
  {
    id: 4,
    nome: 'Parque das Águas Encantadas',
    categoria: 'Parque',
    data: App.util.dataRelativa(12),
    horario: '09:00',
    abertura: '09:00',
    local: 'Parque das Águas Encantadas',
    endereco: 'Rodovia dos Inconfidentes, km 12 — Cachoeira do Campo/MG',
    classificacao: 'Livre (menores de 12 anos acompanhados)',
    duracao: 'das 9:00 às 17:00',
    imagem: 'img/evento-4.svg',
    imagemAlt: 'Tobogã colorido descendo para uma piscina azul',
    descricao: 'Dia inteiro no parque aquático, com piscinas aquecidas, toboáguas e área infantil. O ingresso vale para um dia.',
    atracoes: [
      { nome: 'Tobogã Kamikaze', detalhe: 'Altura mínima 1,40 m' },
      { nome: 'Rio Lento', detalhe: 'Para todas as idades' },
      { nome: 'Piscina de Ondas', detalhe: 'Ondas a cada 30 min' },
      { nome: 'Ilha Kids', detalhe: 'Até 10 anos' }
    ],
    ingressos: {
      inteira: { preco: 90, disponivel: 300 },
      meia: { preco: 45, disponivel: 150 }
    }
  },
  {
    id: 5,
    nome: 'Concerto de Fim de Ano',
    categoria: 'Concerto',
    data: App.util.dataRelativa(20),
    horario: '20:00',
    abertura: '19:15',
    local: 'Centro de Convenções Vila Rica',
    endereco: 'Rua Diogo de Vasconcelos, 328 — Pilar, Ouro Preto/MG',
    classificacao: 'Livre',
    duracao: '1 h 30 min',
    imagem: 'img/evento-5.svg',
    imagemAlt: 'Silhueta de violinos e partituras douradas',
    descricao: 'A Orquestra Jovem de Minas apresenta clássicos natalinos e trilhas de cinema, com participação de coral infantil.',
    atracoes: [
      { nome: 'Orquestra Jovem de Minas', detalhe: '45 músicos' },
      { nome: 'Coral Sementes', detalhe: 'Coral infantil' }
    ],
    ingressos: {
      inteira: { preco: 150, disponivel: 0 },   // totalmente esgotado
      meia: { preco: 75, disponivel: 0 }
    }
  },
  {
    id: 6,
    nome: 'Stand-up: Rindo à Toa',
    categoria: 'Comédia',
    data: App.util.dataRelativa(3),
    horario: '21:00',
    abertura: '20:15',
    local: 'Bar e Teatro Chafariz',
    endereco: 'Rua São José, 17 — Centro, Ouro Preto/MG',
    classificacao: '18 anos',
    duracao: '1 h 20 min',
    imagem: 'img/evento-6.svg',
    imagemAlt: 'Microfone sob um holofote em palco escuro',
    descricao: 'Noite de stand-up com três humoristas da região contando histórias sobre república estudantil, ladeiras e pão de queijo. Sessões semanais.',
    atracoes: [
      { nome: 'Marina Ladeira', detalhe: 'Atração principal' },
      { nome: 'Tião Barroco', detalhe: 'Convidado' },
      { nome: 'Duda Pé-de-Moleque', detalhe: 'Mestre de cerimônias' }
    ],
    ingressos: {
      inteira: { preco: 50, disponivel: 18 },
      meia: { preco: 25, disponivel: 9 }
    }
  }
];

/** Busca um evento pelo id (número ou texto). Retorna undefined se não existir. */
App.dados.buscarEvento = function (id) {
  return App.dados.eventos.filter(function (e) { return String(e.id) === String(id); })[0];
};
