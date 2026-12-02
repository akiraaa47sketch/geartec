# Arena X1 · Multiplayer

Um único serviço Node serve o jogo (pasta `public/`) e os lobbies via WebSocket (`/ws`).

## Estrutura
```
server.js              servidor: arquivos de public/ + lobbies WebSocket
public/index.html      telas e HUD (só marcação)
public/css/style.css   estilos
public/js/             código do jogo, carregado nesta ordem:
  core.js          THREE, configurações salvas, cena, câmera, renderer, utilitários
  textures.js      texturas procedurais e materiais
  map.js           mapa, props de cobertura, lista de coberturas
  character.js     armas, skins, modelo do personagem
  combat.js        som, dano/derrubado/execução, tiro, pose, física comum
  player.js        movimento, corrida, esquiva, cobertura, corner rush, ações do jogador
  grenade.js       granadas: mira com prévia do arco, física (quica), explosão
  bot.js           IA do bot
  render.js        FSR, HUD e loop principal
  menu.js          menus, teclado/mouse, personalização
  multiplayer.js   cliente WebSocket
  gamepad.js       controle
  main.js          inicialização
```
Os arquivos são scripts comuns (não módulos) e compartilham variáveis globais, então a ordem dos `<script>` no `index.html` importa.

## Testar local
```
npm install
npm start
```
Abra `http://localhost:3000` em duas abas → MULTIPLAYER → CRIAR SALA numa e ENTRAR na outra.

## Deploy no Render
1. Suba esta pasta para um repositório no GitHub.
2. Render → **New + → Blueprint** (usa o `render.yaml`) ou **Web Service** com Build `npm install` e Start `npm start`.
3. Abra a URL `https://SEU-APP.onrender.com`. O cliente conecta sozinho em `wss://SEU-APP.onrender.com/ws`.

> Plano free: o serviço dorme após ~15 min sem uso e a primeira conexão pode levar ~1 min.
> Para abrir o HTML de outro lugar: `index.html?server=wss://SEU-APP.onrender.com/ws`.
> Depois de atualizar o jogo, refaça o deploy do servidor também: a granada no multiplayer usa a mensagem `gren`, que só o `server.js` novo repassa.

## Como funciona
- **Sala:** quem cria é o host e configura na própria sala: kills para vencer (5–50), máximo de jogadores (2–8), times (todos contra todos / 2 / 3 / 4) e mapa (hoje só "Torre do Relógio"; o campo `map` já existe no servidor e na UI).
- **Times:** cada jogador escolhe o time na sala, sem fogo amigo e com placar por time.
- **Autoridade:** o servidor controla salas, times, placar, limite de kills e fim de partida. Movimento e acertos são calculados no cliente de quem atira e o servidor repassa o dano (ver limitações).

## Mecânicas
- **Corrida:** segure **Espaço** (ou Shift) andando: corrida baixa e rápida (4,8 → 7,8 m/s), câmera baixa e tremida, curva pesada e sem atirar (mirar ou atirar freia). Tomar tiro corta a corrida. Correndo de frente numa cobertura você gruda nela com impacto (tremida, poeira e som).
- **Esquiva:** toque em Espaço + direção longe de cobertura = cambalhota (pros lados e pra trás sai na hora; pra frente, toque = cambalhota e segurar = corrida). Ainda segurando depois da cambalhota ou do vault, continua correndo.
- **Cobertura:** qualquer parede, pilar, árvore, caixote ou bloco é cobertura. Baixa (sacos de areia / barreiras, 1,32 m): agachado fica 100% escondido, botão direito levanta pra mirar, atirar sem mirar = tiro cego. Alta (paredes, pilares): só atira pela ponta (segurar mira ou atirar perto da ponta sai do canto sozinho). Correndo, o Espaço alcança coberturas mais longe.
- **Contornar quina:** na ponta de pilares/caixotes/blocos, A/D + Espaço passa pra face lateral da mesma cobertura (se tiver outra cobertura perto, troca pra ela).
- **Armas:** **FUZIL** (automático, 60 balas, bom de longe; rajada longa abre a dispersão), **ESCOPETA** (8 cartuchos, um clique por tiro, padrão fixo de 9 pellets), **PISTOLA** (12 balas, um clique por tiro, forte na cabeça). 1/2/3 ou roda do mouse troca, Q volta pra anterior.
- **Tiro:** cabeça dá mais dano (fuzil 1,75x · pistola 2,2x, com marcador laranja); dano cai com a distância; mirar fecha a dispersão e andar, tiro cego ou pulo abrem; recuo sobe a mira e ela volta sozinha.
- **Escopeta:** colado (até ~2,6 m com 5+ pellets) = GIB; até ~3,5 m derruba de um tiro; mais longe precisa de dois.
- **Recarga ativa:** R começa; R de novo na faixa branca = PERFEITA (pente cheio na hora + 20% de dano, traçante laranja), no resto da zona clara = BOA (pente cheio na hora), fora = TRAVA (+1,2 s).
- **Coronhada:** E (ou botão do meio do mouse; B no controle): investida curta e 40 de dano; termina inimigo derrubado.
- **Granada:** segure G (LB no controle) pra mirar com o arco, solte pra arremessar. 2 por vida, quica e explode em 1,6 s: colada = GIB, dano até ~6,5 m, cobertura no meio reduz o dano e a sua também machuca você.
- **Derrubado + execução:** vida zerada sem gib = cai e rasteja (sangra em 12 s). Perto do inimigo derrubado: **E** ou **F** (B ou X no controle) executa; tiros e coronhada também terminam. Dá pra desligar no treino e na sala ("Vida zerada").
- **Poder de parada:** tomar tiro deixa você mais lento por ~0,3 s.
- **Câmera:** V troca o ombro; na cobertura ela vai pro lado que você anda.
- **Bot:** procura cobertura do lado oposto ao seu com visão pra você, corre entre coberturas, levanta pra atirar e abaixa, recarrega escondido, troca de posição se for flanqueado, avança com a escopeta, dá coronhada colado, joga granada se você acampa na mesma cobertura, rola pra fugir das suas granadas e executa você se te derrubar.

## Limitações atuais
- Sem anti-cheat: acertos (inclusive de granada e coronhada) são confiados a quem atira; cada cliente simula o voo da granada e só o dono aplica o dano.
- Não dá para entrar numa partida já iniciada.
- Voadora (cover slip) e o mira-vermelha do crosshair ainda só funcionam contra o bot do treino.
- Todos precisam estar com a mesma versão do `index.html` (o índice de cobertura enviado na rede depende da lista de coberturas).
- Mapas: para adicionar, crie a geometria por índice de `cfg.map` (hoje o mapa é construído direto no script).
