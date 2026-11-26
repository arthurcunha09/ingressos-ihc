/* =====================================================================
   data-cu6.js — ingressos FALSOS do CU6 (Emitir e consultar ingresso).
   Todos vinculados ao CPF de teste 123.456.789-09.
   Datas relativas a hoje, para o ingresso "de hoje" funcionar em qualquer dia.

   O CU de compra pode acrescentar ingressos novos com
   App.dados.ingressos.push({...}) usando o mesmo formato.
   ===================================================================== */

App.dados.ingressos = [
  {
    codigo: 'ENT-7F3K-2Q9P',
    cpf: '12345678909',
    titular: 'Ana Beatriz Souza',
    pedido: '48213',
    eventoId: 1,                       // Festival Rock na Serra — HOJE
    data: App.util.dataRelativa(0),
    horario: '20:00',
    tipo: 'inteira',
    valor: 120,
    situacao: 'valido'                 // valido | utilizado | cancelado
  },
  {
    codigo: 'ENT-9M2D-7HXA',
    cpf: '12345678909',
    titular: 'Ana Beatriz Souza',
    pedido: '48377',
    eventoId: 3,                       // Circo Estrela do Sul — futuro
    data: App.util.dataRelativa(9),
    horario: '16:00',
    tipo: 'meia',
    valor: 35,
    situacao: 'valido'
  },
  {
    codigo: 'ENT-4C8B-1LZT',
    cpf: '12345678909',
    titular: 'Ana Beatriz Souza',
    pedido: '47102',
    eventoId: 6,                       // Stand-up — sessão da semana passada, já utilizado
    data: App.util.dataRelativa(-7),
    horario: '21:00',
    tipo: 'inteira',
    valor: 50,
    situacao: 'utilizado',
    utilizadoAs: '20:41'
  },
  {
    codigo: 'ENT-2R6W-5NQE',
    cpf: '12345678909',
    titular: 'Ana Beatriz Souza',
    pedido: '47950',
    eventoId: 4,                       // Parque — cancelado a pedido do usuário
    data: App.util.dataRelativa(12),
    horario: '09:00',
    tipo: 'inteira',
    valor: 90,
    situacao: 'cancelado'
  }
];
