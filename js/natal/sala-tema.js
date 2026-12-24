// Tema "Natal" do jogo da memória em sala (evento de Natal): 12 cartas Beaterista Play. Só aparece dentro da sala de Natal (nunca na grade de temas normal).
const A = 'assets/natal-sala/';
const C = (id, name) => ({ id: `sala-${id}`, name, img: `${A}${id}.webp` });
export const PARES_SALA = [4, 8, 12];
export const TEMA_NATAL_SALA = {
  id: 'natal', title: 'Natal', blurb: 'sala de Natal, 4, 8 ou 12 pares', open: true, oculto: true, verso: `${A}verso.webp`,
  items: [C('rena', 'Rena'), C('papai-noel', 'Papai Noel'), C('biscoito-de-natal', 'Biscoito de Natal'), C('meia-de-natal', 'Meia de Natal'), C('sino', 'Sino'), C('guirlanda', 'Guirlanda'), C('bengala', 'Bengala'), C('treno', 'Trenó'), C('duende', 'Duende'), C('vela', 'Vela'), C('estrela', 'Estrela'), C('bola-de-natal', 'Bola de Natal')],
};
