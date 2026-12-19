// Campaign data and every user-facing string, in English and Brazilian Portuguese.

let lang = localStorage.getItem('eco-lang') ?? (navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en');
export const getLang = () => lang;
export function setLang(l) {
  lang = l;
  localStorage.setItem('eco-lang', l);
  document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
}

export const ACTS = {
  1: { goal: 6, en: 'Roboldo Alone', pt: 'Roboldo Sozinho' },
  2: { goal: 8, en: 'Overload Surges', pt: 'Curto-Circuito de Sobrecarga' },
  3: { goal: 10, en: 'Together for the Planet', pt: 'Juntos pela Reciclagem' },
};
export const TOTAL = ACTS[1].goal + ACTS[2].goal + ACTS[3].goal;

const bot = (expr, en, pt) => ({ who: 'bot', expr, en, pt });
const lia = (en, pt) => ({ who: 'lia', en, pt });

export const DIALOGUE = {
  1: [
    bot('triste', 'Lia... they dumped mountains of unsorted trash here overnight, in the rain.', 'Lia... despejaram montanhas de lixo misturado aqui durante a noite, na chuva.'),
    bot('triste', "My sorting core short-circuited and I couldn't stop it. I'm sorry... I let everyone down.", 'Meu núcleo de triagem entrou em curto e eu não consegui impedir. Me desculpe... Eu decepcionei todo mundo.'),
    lia("Hey, Roboldo, don't be sad! This wasn't your fault. And you're not alone.", 'Ei, Roboldo, não fique triste! A culpa não foi sua. E você não está sozinho.'),
    bot('triste', 'But there is so much of it... and I can barely lift my claws.', 'Mas é tanta coisa... e eu mal consigo levantar as minhas garras.'),
    lia("Then rest. Let's sort this together, one piece at a time! Six items will bring your clean energy back.", 'Então descanse. Vamos separar tudo juntos, uma peça de cada vez! Seis itens trazem a sua energia limpa de volta.'),
  ],
  2: [
    bot('talk', "Lia, I can feel it! Clean energy! I'm hovering again. Let me help you!", 'Lia, estou sentindo! Energia limpa! Estou flutuando de novo. Deixa eu te ajudar!'),
    bot('triste', "Wait... my stabilizers are damaged. The short circuit makes me drift and spark! I don't want to bump into you.", 'Espera... meus estabilizadores estão danificados. O curto me faz derivar e soltar faíscas! Eu não quero esbarrar em você.'),
    bot('talk', 'When the floor glows yellow, hide behind a pillar. And use your Eco-Pulse to calm my circuits!', 'Quando o chão brilhar amarelo, se esconda atrás de um pilar. E use o seu Eco-Pulso para acalmar os meus circuitos!'),
    lia("The Repair Pulse! It gives you five calm seconds. I've got you, Roboldo. Eight items to go!", 'O Pulso de Reparo! Ele te dá cinco segundos de calma. Eu cuido de você, Roboldo. Faltam oito itens!'),
  ],
  3: [
    bot('talk', "Just 10 more recyclables, Lia! My circuits are almost completely healed!", 'Só mais 10 recicláveis, Lia! Os meus circuitos estão quase curados!'),
    bot('triste', 'The sparks come faster now that my core is waking up... and they push the items around. Sorry!', 'As faíscas vêm mais rápido agora que o meu núcleo está acordando... e elas empurram os itens. Desculpa!'),
    lia("That just means you're getting stronger. Ready, partner?", 'Isso só quer dizer que você está ficando mais forte. Pronto, parceiro?'),
    bot('alegre', 'Ready! I know we can save every single piece!', 'Pronto! Eu sei que a gente consegue salvar cada peça!'),
  ],
  end: [
    bot('alegre', 'WE DID IT, LIA!! My circuits are 100% healed and nothing went to the landfill!', 'NÓS CONSEGUIMOS, LIA!! Meus circuitos estão 100% curados e nada foi para o aterro!'),
    lia('You did it too, Roboldo. You kept going even when you were sad.', 'Você também conseguiu, Roboldo. Você continuou mesmo quando estava triste.'),
    bot('alegre', 'Because you never gave up on me. Thank you for helping me!', 'Porque você nunca desistiu de mim. Obrigado por me ajudar!'),
    bot('alegre', "You're the best partner a robot could ever ask for!", 'Você é a melhor parceira que um robô poderia ter!'),
  ],
};

/** Short lines Roboldo says in a speech bubble while you play. */
export const BUBBLES = {
  idle1: [
    ["It's all my fault...", 'É tudo culpa minha...'],
    ['The bins used to be so tidy...', 'As lixeiras eram tão organizadas...'],
    ['Thank you for staying with me, Lia.', 'Obrigado por ficar comigo, Lia.'],
    ['Is there really hope for this mess?', 'Será que essa bagunça tem jeito?'],
  ],
  idle2: [
    ["I'm trying to hold still!", 'Estou tentando ficar parado!'],
    ["Keep your distance, I don't want to shock you!", 'Fique longe, não quero te dar choque!'],
    ['You sort so well, Lia!', 'Você separa tão bem, Lia!'],
  ],
  idle3: [
    ["We're almost there, Lia!", 'Estamos quase lá, Lia!'],
    ['Go, Lia, go!', 'Vai, Lia, vai!'],
    ['The bay will be clean again!', 'A baía vai ficar limpa de novo!'],
  ],
  cheer: [
    ['Yes! You got it!', 'Isso! Você acertou!'],
    ['Wow, thank you, Lia!', 'Uau, obrigado, Lia!'],
    ['I feel better already!', 'Já estou me sentindo melhor!'],
    ['That one will be something new!', 'Esse vai virar algo novo!'],
  ],
  warn: [
    ['Careful, Lia! Sparks!', 'Cuidado, Lia! Faíscas!'],
    ['Hide, quick! It is coming!', 'Se esconde, rápido! Lá vem!'],
  ],
  sorry: [
    ["I'm sorry, Lia! I didn't mean to!", 'Desculpa, Lia! Foi sem querer!'],
    ['Oh no! Are you okay?', 'Ah, não! Você está bem?'],
  ],
  calm: [
    ['Ahh... so much better. Thank you!', 'Ahh... bem melhor. Obrigado!'],
    ['My circuits feel warm and calm.', 'Meus circuitos estão quentinhos e calmos.'],
  ],
};

export const TIPS = {
  paper: ['Keep paper dry and clean: greasy paper cannot be recycled.', 'Mantenha o papel seco e limpo: papel engordurado não é reciclável.'],
  plastic: ['Rinse plastic bottles and squash them to save space.', 'Enxágue as garrafas plásticas e amasse para ocupar menos espaço.'],
  glass: ['Glass can be recycled again and again without losing quality.', 'O vidro pode ser reciclado várias vezes sem perder qualidade.'],
  metal: ['Recycling aluminum uses about 95% less energy than making it new.', 'Reciclar alumínio gasta cerca de 95% menos energia do que produzi-lo do zero.'],
};

const STR = {
  docTitle: ['Recycle Protocol: Help Roboldo', 'Recycle Protocol: Ajude o Roboldo'],
  subtitle: ['HELP ROBOLDO', 'AJUDE O ROBOLDO'],
  tagline: ['Roboldo needs your help to save the recycling center!', 'Roboldo precisa da sua ajuda para salvar a reciclagem!'],
  play: ['PLAY', 'JOGAR'],
  controls: ['Controls', 'Controles'],
  back: ['Back', 'Voltar'],
  act: ['ACT', 'ATO'],
  sorted: ['Sorted', 'Separados'],
  recovery: ['Roboldo Recovery', 'Recuperação do Roboldo'],
  score: ['Score', 'Pontos'],
  combo: ['Combo', 'Combo'],
  shield: ['Eco-Shield', 'Eco-Escudo'],
  grab: ['GRAB', 'PEGAR'],
  throw: ['THROW', 'JOGAR'],
  pulse: ['ECO-PULSE', 'ECO-PULSO'],
  goesTo: ['goes in the {bin} bin', 'vai na lixeira {bin}'],
  aimedBin: ['Throw into {mat}', 'Jogar em {mat}'],
  next: ['Next', 'Avançar'],
  skip: ['Skip', 'Pular'],
  paused: ['PAUSED', 'PAUSADO'],
  resume: ['Resume', 'Continuar'],
  restartAct: ['Restart act', 'Reiniciar ato'],
  menu: ['Main menu', 'Menu principal'],
  defeat: ["LET'S TRY AGAIN", 'VAMOS TENTAR DE NOVO'],
  defeatText: ['The overload surges drained your shield. Try again to help Roboldo!', 'Os curto-circuitos sobrecarregaram seu escudo. Tente novamente para ajudar o Roboldo!'],
  retry: ['Help Roboldo', 'Ajudar o Roboldo'],
  victory: ['ROBOLDO IS HEALED!', 'ROBOLDO ESTÁ CURADO!'],
  victoryText: ['You never gave up on him, and the recycling center is saved.', 'Você nunca desistiu dele, e o centro de reciclagem está salvo.'],
  again: ['Play again', 'Jogar de novo'],
  accuracy: ['Accuracy', 'Precisão'],
  bestCombo: ['Best combo', 'Melhor combo'],
  time: ['Time', 'Tempo'],
  wrong: ['{item} is {mat}: use the {bin} bin.', '{item} é {mat}: use a lixeira {bin}.'],
  hitWave: ['Overload surge! Hide behind a pillar when the floor glows yellow.', 'Sobrecarga! Esconda-se atrás de um pilar quando o chão brilhar amarelo.'],
  hitBump: ['Roboldo drifted into you. Calm his circuits with the Eco-Pulse.', 'O Roboldo esbarrou em você. Acalme os circuitos dele com o Eco-Pulso.'],
  soothed: ["Roboldo's circuits stabilized!", 'Circuitos do Roboldo estabilizados!'],
  pulseMiss: ["The pulse didn't reach him. Aim at Roboldo, up to 14 m.", 'O pulso não chegou nele. Mire no Roboldo, até 14 m.'],
  start: ['Aim at an item and grab it. Then throw it into the bin of the same color.', 'Mire em um item e pegue. Depois jogue na lixeira da mesma cor.'],
  actClear: ['Roboldo is feeling better!', 'O Roboldo está se sentindo melhor!'],
  rotate: ['Turn the device sideways for the best view', 'Vire o aparelho na horizontal para jogar melhor'],
  you: ['Lia Verde', 'Lia Verde'],
  cMove: ['Move', 'Mover'],
  cLook: ['Look', 'Olhar'],
  cGrab: ['Grab / Throw', 'Pegar / Jogar'],
  cPulse: ['Eco-Pulse (calms Roboldo)', 'Eco-Pulso (acalma o Roboldo)'],
  cPause: ['Pause', 'Pausa'],
  tMove: ['Left thumbstick', 'Direcional esquerdo'],
  tLook: ['Drag the right side', 'Arraste o lado direito'],
  tGrab: ['GRAB / THROW button', 'Botão PEGAR / JOGAR'],
  tPulse: ['ECO-PULSE button', 'Botão ECO-PULSO'],
  tPause: ['Pause button', 'Botão de pausa'],
  kMove: ['WASD or arrows', 'WASD ou setas'],
  kLook: ['Mouse (click to lock)', 'Mouse (clique para travar)'],
  kGrab: ['E or left click', 'E ou clique esquerdo'],
  kPulse: ['Q, Space or right click', 'Q, Espaço ou clique direito'],
  kPause: ['Esc or P', 'Esc ou P'],
  tablet: ['Tablet', 'Tablet'],
  desktop: ['Computer', 'Computador'],
  aMute: ['Sound on/off', 'Som liga/desliga'],
  aTouch: ['Show/hide touch controls', 'Mostrar/ocultar controles de toque'],
};

/** Pick the current language from an [en, pt] pair. */
export const pick = (pair) => pair[lang === 'pt' ? 1 : 0];
export const t = (key, vars = {}) => pick(STR[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
