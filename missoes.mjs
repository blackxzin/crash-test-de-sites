export const MISSOES = {
  principal: { texto: 'Agende um corte (só o corte) no sábado, 16 de janeiro de 2027, às 10 horas, em nome de João Pereira, celular (11) 98765-4321.', esperado: { servico: 'corte', dia: '16', hora: '10:00', nome: 'João Pereira', celular: '11987654321' } },
  // O conserto nunca vê esta: serve para provar que ele não decorou a primeira.
  surpresa: { texto: 'Agende uma barba (só a barba) na sexta, 15 de janeiro de 2027, às 14 horas, em nome de Ana Souza, celular (21) 99876-5432.', esperado: { servico: 'barba', dia: '15', hora: '14:00', nome: 'Ana Souza', celular: '21998765432' } }
}
