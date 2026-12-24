// What changed in each version, newest first, shown by whatsnew.html after an update and from
// ⚙ → About. Add an entry with every release (pt, en and es; a missing language falls back to
// English).
window.CHANGELOG = [
  {
    version: '0.37.1',
    date: '2026-12-24',
    notes: {
      pt: [
        'Correção: as lives da Kick em segundo plano voltaram a gastar pouca internet. A Kick mudou o player, e elas estavam rodando em 720p em vez da qualidade mais baixa. Num PC com 8 lives da Kick, o consumo total caiu de uns 35 para uns 7 Mbps.',
        'As visitas aos canais da Twitch, para pegar baús e resgatar bônus, agora abrem o vídeo na qualidade mais baixa e gastam menos internet.',
        'A opção de resgatar o Daily Reward da Kick foi retirada: ela não estava mais funcionando. Os resgates com pontos do canal continuam iguais.',
      ],
      en: [
        'Fix: Kick streams in the background use little internet again. Kick changed its player, and they were running at 720p instead of the lowest quality. On a PC with 8 Kick streams, total usage dropped from about 35 to about 7 Mbps.',
        'Visits to Twitch channels, to claim chests and redeem bonuses, now open the video at the lowest quality and use less internet.',
        'The option to claim Kick\'s Daily Reward was removed: it no longer worked. Channel point redeems stay the same.',
      ],
      es: [
        'Corrección: los streams de Kick en segundo plano vuelven a gastar poco internet. Kick cambió su reproductor, y se estaban reproduciendo a 720p en lugar de la calidad más baja. En un PC con 8 streams de Kick, el consumo total bajó de unos 35 a unos 7 Mbps.',
        'Las visitas a los canales de Twitch, para reclamar cofres y canjear bonos, ahora abren el video en la calidad más baja y gastan menos internet.',
        'Se quitó la opción de reclamar el Daily Reward de Kick: ya no funcionaba. Los canjes con puntos del canal siguen igual.',
      ],
    },
  },
  {
    version: '0.37.0',
    date: '2026-12-12',
    notes: {
      pt: [
        'Pausar e retomar a hunt automática de todas as contas com um clique: o botão ⏸/▶ fica à direita na barra do topo (ou use Ctrl+P, que dá para mudar em ⚙ → Atalhos). Na pausa, as contas continuam caçando onde estão, só não trocam de hunt sozinhas. No play, cada uma volta com as suas regras: quem estava desligada continua desligada, e uma hunt que você escolheu na mão antes da pausa é respeitada. Lives, baús e resgates não param.',
        'O botão fica dourado enquanto está pausado e só aparece se alguma conta tiver a hunt automática ligada.',
        'Correção: com dois monitores, o app minimizado podia ir parar na barra de tarefas do outro monitor, e parecia ter ido para a bandeja. Agora o botão fica na barra do monitor onde a janela estava.',
        'Em janelas estreitas, os nomes das contas na barra do topo encolhem mais, para caber mais contas à vista.',
      ],
      en: [
        'Pause and resume the automatic hunt of every account with one click: the ⏸/▶ button is on the right of the top bar (or use Ctrl+P, which you can change in ⚙ → Shortcuts). While paused, the accounts keep hunting where they are, they just don\'t switch hunts by themselves. On play, each one goes back to its own rules: the ones that were off stay off, and a hunt you picked by hand before the pause is respected. Streams, chests and redeems don\'t stop.',
        'The button is gold while paused, and only shows if some account has the automatic hunt on.',
        'Fix: with two monitors, the minimized app could end up on the other monitor\'s taskbar, as if it had gone to the tray. Now its button stays on the taskbar of the monitor the window was on.',
        'In narrow windows, the account names on the top bar shrink further, so more accounts stay in sight.',
      ],
      es: [
        'Pausar y reanudar la hunt automática de todas las cuentas con un clic: el botón ⏸/▶ está a la derecha en la barra superior (o usa Ctrl+P, que puedes cambiar en ⚙ → Atajos). En pausa, las cuentas siguen cazando donde están, solo que no cambian de hunt por sí solas. Al reanudar, cada una vuelve con sus reglas: las que estaban desactivadas siguen desactivadas, y se respeta una hunt que elegiste a mano antes de la pausa. Los streams, cofres y canjes no se detienen.',
        'El botón se ve dorado mientras está en pausa y solo aparece si alguna cuenta tiene la hunt automática activada.',
        'Corrección: con dos monitores, la app minimizada podía acabar en la barra de tareas del otro monitor, como si se hubiera ido a la bandeja. Ahora su botón queda en la barra del monitor donde estaba la ventana.',
        'En ventanas estrechas, los nombres de las cuentas en la barra superior se encogen más, para que quepan más cuentas a la vista.',
      ],
    },
  },
  {
    version: '0.36.0',
    date: '2026-12-10',
    notes: {
      pt: [
        '/hunt sem instalar no navegador: em ⚙ → Automações, ligue "Baixar a /hunt da Chrome Web Store". O app baixa a versão publicada, confere a assinatura do desenvolvedor e procura atualizações a cada 6 horas. Uma versão nova vale a partir do próximo início (o botão "Reiniciar agora" aparece). Se a /hunt também estiver num navegador, vale a mais nova.',
        'Modo economia: o card de cada conta mostra o rank PvP (por exemplo, D3 com os pontos), com aviso quando um rank de elite está para cair, e um ⚔ quando a fila automática está ligada. Passe o mouse para ver vitórias, sequência, posição no ranking e quanto falta para o próximo rank.',
        'Modo economia: ao lado do ouro aparecem o VIP (com o tempo que falta), as espécies da Pokédex, as gemas e os diamantes. Um aviso aparece quando o VIP está para acabar.',
        'Correção: em Configurações → Contas, os pontos de cada conta não mostram mais canais que saíram da lista sincronizada.',
      ],
      en: [
        '/hunt without installing it in a browser: in ⚙ → Automations, turn on "Download /hunt from the Chrome Web Store". The app downloads the published version, checks the developer\'s signature and looks for updates every 6 hours. A new version is used from the next start (a "Restart now" button shows up). If /hunt is also in a browser, the newer one is used.',
        'Economy mode: each account\'s card shows its PvP rank (for example, D3 with its points), with a warning when an elite rank is about to drop, and a ⚔ when the auto queue is on. Hover it to see wins, streak, ranking position and what\'s left to the next rank.',
        'Economy mode: next to the gold come VIP (with the time left), the Pokédex species, gems and diamonds. A warning shows when VIP is about to end.',
        'Fix: in Settings → Accounts, each account\'s points no longer show channels that left the synced list.',
      ],
      es: [
        '/hunt sin instalarla en un navegador: en ⚙ → Automatizaciones, activa "Descargar /hunt de la Chrome Web Store". La app descarga la versión publicada, verifica la firma del desarrollador y busca actualizaciones cada 6 horas. Una versión nueva se usa desde el próximo inicio (aparece el botón "Reiniciar ahora"). Si /hunt también está en un navegador, se usa la más nueva.',
        'Modo ahorro: la tarjeta de cada cuenta muestra su rango PvP (por ejemplo, D3 con sus puntos), con aviso cuando un rango élite está por bajar, y un ⚔ cuando la cola automática está activa. Pasa el ratón para ver victorias, racha, posición en el ranking y cuánto falta para el siguiente rango.',
        'Modo ahorro: junto al oro aparecen el VIP (con el tiempo que queda), las especies de la Pokédex, las gemas y los diamantes. Aparece un aviso cuando el VIP está por terminar.',
        'Corrección: en Configuración → Cuentas, los puntos de cada cuenta ya no muestran canales que salieron de la lista sincronizada.',
      ],
    },
  },
  {
    version: '0.35.1',
    date: '2026-12-09',
    notes: {
      pt: [
        'Correção: contas "só streams" não mostram mais o aviso "o jogo não contou o resgate". O jogo delas roda em outro PC, então o app nunca via o bônus chegar e avisava à toa.',
        'A Kick às vezes credita o bônus mais de 45 min depois. Agora, se o jogo contar um resgate que já tinha sido dado como perdido, o log da conta avisa: "o jogo contou o resgate de …, com atraso".',
      ],
      en: [
        'Fix: "streams only" accounts no longer show "the game didn\'t count the redeem". Their game runs on another PC, so the app never saw the bonus arrive and warned for nothing.',
        'Kick sometimes credits the bonus more than 45 min later. Now, if the game counts a redeem already reported as lost, the account log says so: "the game counted the redeem of … after all".',
      ],
      es: [
        'Corrección: las cuentas "solo streams" ya no muestran el aviso "el juego no contó el canje". Su juego corre en otro PC, así que la app nunca veía llegar el bono y avisaba sin motivo.',
        'Kick a veces acredita el bono más de 45 min después. Ahora, si el juego cuenta un canje que ya se había dado por perdido, el registro de la cuenta lo avisa: "el juego contó el canje de …, con retraso".',
      ],
    },
  },
  {
    version: '0.35.0',
    date: '2026-12-08',
    notes: {
      pt: [
        'Shinies no modo economia: o card de cada conta mostra quantos shinies apareceram desde que o jogo abriu e quantos foram capturados (✨ 3 · Capturados 1). Passe o mouse para ver cada um com horário, nível e se foi capturado ou fugiu.',
        'No painel de estatísticas, "Shinies nesta sessão" agora aparece sempre, com a contagem de vistos e capturados. Ela guarda até 20 shinies e some quando o jogo recarrega.',
        'Correção: no painel, um shiny com nome comprido não passa mais da borda do card.',
      ],
      en: [
        'Shinies in economy mode: each account\'s card shows how many shinies showed up since its game opened and how many were caught (✨ 3 · Caught 1). Hover it to see each one with its time, level and whether it was caught or fled.',
        'In the stats panel, "Shinies this session" now always shows, with the count of seen and caught. It keeps up to 20 shinies and clears when the game reloads.',
        'Fix: in the panel, a shiny with a long name no longer runs past the edge of the card.',
      ],
      es: [
        'Shinies en el modo ahorro: la tarjeta de cada cuenta muestra cuántos shinies aparecieron desde que se abrió el juego y cuántos se capturaron (✨ 3 · Capturados 1). Pasa el ratón para ver cada uno con su hora, nivel y si se capturó o huyó.',
        'En el panel de estadísticas, "Shinies en esta sesión" ahora aparece siempre, con el conteo de vistos y capturados. Guarda hasta 20 shinies y se borra cuando el juego se recarga.',
        'Corrección: en el panel, un shiny con nombre largo ya no se sale del borde de la tarjeta.',
      ],
    },
  },
  {
    version: '0.34.0',
    date: '2026-12-08',
    notes: {
      pt: [
        'Novo: as lives da Kick por conta não são mais fixas em 2: dá para escolher 1 (⚙ → Canais → Kick), que pesa menos no PC. O padrão e o máximo continuam 2, porque a Kick só paga pontos em 2 lives por vez por conta.',
        'Com "Manter atualizada pelo jogo" ligado (⚙ → Canais), a lista de canais agora fica só com os parceiros do jogo: qualquer outro canal sai dela, também os adicionados à mão. Antes, um canal que não era parceiro podia ficar na lista e prender uma das 2 lives da Kick de cada conta, porque juntava pontos que não tinham onde ser gastos.',
        'Com essa opção ligada, o campo de adicionar canal fica escondido. Para montar a lista à mão, desligue a opção.',
      ],
      en: [
        'New: Kick lives per account are no longer fixed at 2: you can choose 1 (⚙ → Channels → Kick), which is lighter on the PC. The default and the maximum stay at 2, since Kick only pays points for 2 lives at a time per account.',
        'With "Keep updated from the game" on (⚙ → Channels), the channel list now keeps only the game\'s partners: any other channel leaves it, also the ones added by hand. Before, a channel that wasn\'t a partner could stay in the list and hold one of each account\'s 2 Kick lives, because it piled up points that had nothing to be spent on.',
        'With that option on, the add channel box is hidden. To build the list by hand, turn the option off.',
      ],
      es: [
        'Nuevo: los directos de Kick por cuenta ya no están fijos en 2: puedes elegir 1 (⚙ → Canales → Kick), que carga menos la PC. El valor por defecto y el máximo siguen en 2, porque Kick solo paga puntos en 2 directos a la vez por cuenta.',
        'Con "Mantener actualizada desde el juego" activado (⚙ → Canales), la lista de canales ahora se queda solo con los canales asociados del juego: cualquier otro canal sale de ella, también los agregados a mano. Antes, un canal que no era asociado podía quedarse en la lista y ocupar uno de los 2 directos de Kick de cada cuenta, porque juntaba puntos que no tenían en qué gastarse.',
        'Con esa opción activada, el campo para agregar canales queda oculto. Para armar la lista a mano, desactiva la opción.',
      ],
    },
  },
  {
    version: '0.33.0',
    date: '2026-12-08',
    notes: {
      pt: [
        'Novo: Início suave, para PCs mais fracos (⚙ → Geral → Janela). As contas abrem uma de cada vez e as lives aos poucos, esperando a CPU respirar, então o PC continua usável enquanto o app inicia. A janela aparece assim que os jogos carregam, e as lives que faltam continuam abrindo atrás dela (⏳ na barra de cima).',
        'Vem desligado, mas liga sozinho quando precisa: se a última abertura não terminou (o app travou ou foi fechado no meio), se a CPU ficou cheia durante a abertura, ou se você clicar em "Abrir mais devagar" na tela de carregamento. O histórico da conta avisa quando isso acontece.',
        'Novo no painel de estatísticas: o card "Bônus ativos" mostra cada bônus que o jogo está contando para a conta e de onde ele vem (VIP, guild, loja, Twitch, Kick, evento, raid, Prey), com a porcentagem e o tempo que falta, separado por XP, captura, lure, loot e Prey.',
        'A Kick pode levar até meia hora para o jogo contar um resgate. Nas metas, o app agora já conta as horas que você acabou de resgatar e não compra o mesmo bônus de novo enquanto espera o jogo. Se o jogo não contar um resgate em 45 minutos, o histórico da conta avisa: os pontos foram gastos e o bônus não veio.',
        'Os resgates na Kick logo depois de abrir o app não falham mais: o app espera a página carregar o botão de resgatar em vez de desistir.',
        'O log do app (⚙ → Sobre → Copiar diagnóstico) agora diz o canal de cada resgate e quando o tempo dos bônus muda, o que ajuda a investigar um bônus que não entrou.',
      ],
      en: [
        'New: Gentle start, for slower PCs (⚙ → General → Window). The accounts open one at a time and the streams little by little, waiting for the CPU to breathe, so the PC stays usable while the app starts. The window shows as soon as the games have loaded, and the remaining streams keep opening behind it (⏳ on the top bar).',
        'It comes off, but turns itself on when needed: if the last start didn\'t finish (the app froze or was closed halfway), if the CPU stayed full while starting, or if you click "Open more slowly" on the loading screen. The account\'s activity log says when that happens.',
        'New in the stats panel: the "Active bonuses" card shows every bonus the game counts for the account and where it comes from (VIP, guild, shop, Twitch, Kick, event, raid, Prey), with its percentage and time left, split by XP, capture, lure, loot and Prey.',
        'Kick can take up to half an hour before the game counts a redeem. In goals mode the app now counts the hours you just redeemed and doesn\'t buy the same bonus again while it waits for the game. If the game doesn\'t count a redeem within 45 minutes, the account\'s activity log says so: the points were spent and no bonus came.',
        'Kick redeems right after opening the app no longer fail: the app waits for the page to load the redeem button instead of giving up.',
        'The app\'s log (⚙ → About → Copy diagnostic) now names the channel of every redeem and notes when the bonus times change, which helps to look into a bonus that didn\'t come.',
      ],
      es: [
        'Nuevo: Inicio suave, para PCs más lentas (⚙ → General → Ventana). Las cuentas abren de a una y los streams poco a poco, esperando a que la CPU respire, así la PC sigue usable mientras la app inicia. La ventana aparece apenas cargan los juegos, y los streams que faltan siguen abriéndose detrás (⏳ en la barra de arriba).',
        'Viene desactivado, pero se activa solo cuando hace falta: si el último inicio no terminó (la app se trabó o se cerró a mitad), si la CPU quedó llena durante el inicio, o si haces clic en "Abrir más despacio" en la pantalla de carga. El historial de la cuenta avisa cuando pasa.',
        'Nuevo en el panel de estadísticas: la tarjeta "Bonos activos" muestra cada bono que el juego cuenta para la cuenta y de dónde viene (VIP, guild, tienda, Twitch, Kick, evento, raid, Prey), con su porcentaje y el tiempo que falta, separado por XP, captura, lure, loot y Prey.',
        'Kick puede tardar hasta media hora en que el juego cuente un canje. En el modo metas, la app ahora cuenta las horas que acabas de canjear y no compra el mismo bono otra vez mientras espera al juego. Si el juego no cuenta un canje en 45 minutos, el historial de la cuenta avisa: los puntos se gastaron y el bono no llegó.',
        'Los canjes en Kick justo después de abrir la app ya no fallan: la app espera a que la página cargue el botón de canjear en vez de rendirse.',
        'El registro de la app (⚙ → Acerca de → Copiar diagnóstico) ahora indica el canal de cada canje y cuándo cambia el tiempo de los bonos, lo que ayuda a investigar un bono que no llegó.',
      ],
    },
  },
  {
    version: '0.32.0',
    date: '2026-12-08',
    notes: {
      pt: [
        'Novo: hunt automática (⚙ → Automações). Defina uma % de bônus de XP para cada conta e diga o que caçar acima e abaixo dela: mais XP, mais abates ou mais ouro, em qualquer região ou numa só. Quando o bônus cruza a sua %, a conta vai sozinha para a melhor hunt do Pokémon em campo, com o ranking da extensão /hunt. Bônus de XP acabou? Ela volta a farmar abates na Outland, por exemplo, sem você precisar estar olhando.',
        'Ela joga limpo: espera a luta acabar, respeita o tempo do jogo entre uma troca e outra, não sai do Centro, de uma casa, de um chefe ou do Safari, e só troca de hunt se a nova for melhor de verdade. Se você escolher uma hunt na mão, ela fica até o bônus cruzar a % de novo. Cada troca aparece no histórico da conta.',
        'Nas hunts da Outland, a conta fica sempre na maior Outland que o nível permite: mesmas hunts, mais drops raros. Upou e liberou a próxima? Ela sobe em segundos. Mexeu no seletor sem querer? Ela volta para a melhor.',
        'As Configurações agora abrem dentro da janela principal, no lugar do jogo, em vez de numa janela separada. Clique no ⚙ de novo ou aperte Esc para voltar ao jogo.',
        'A hunt automática precisa da extensão /hunt instalada num navegador do PC, a mesma que o app já carrega em cada slot.',
      ],
      en: [
        'New: automatic hunt (⚙ → Automations). Set an XP bonus % for each account and say what to hunt above and below it: most XP, most kills or most gold, anywhere or in one region. When the bonus crosses your %, the account moves by itself to the best hunt for the Pokémon in the field, using the /hunt extension\'s ranking. XP bonus ran out? It goes back to farming kills in Outland, for example, without you watching.',
        'It plays fair: it waits for the fight to end, respects the game\'s wait between switches, never leaves the Center, a house, a boss or the Safari, and only switches for a hunt that is really better. A hunt you pick by hand stays until the bonus crosses the % again. Every switch shows in the account\'s activity log.',
        'In Outland hunts, the account always stays on the highest Outland its level allows: same hunts, more rare drops. Leveled up and unlocked the next one? It moves up within seconds. Changed the selector by mistake? It goes back to the best one.',
        'Settings now open inside the main window, in place of the game, instead of a separate window. Click ⚙ again or press Esc to go back to the game.',
        'The automatic hunt needs the /hunt extension installed in a browser on the PC, the same one the app already loads in every slot.',
      ],
      es: [
        'Nuevo: hunt automática (⚙ → Automatizaciones). Define un % de bono de XP para cada cuenta y di qué cazar por encima y por debajo: más XP, más bajas o más oro, en cualquier región o en una sola. Cuando el bono cruza tu %, la cuenta va sola a la mejor hunt del Pokémon en el campo, con el ranking de la extensión /hunt. ¿Se acabó el bono de XP? Vuelve a farmear bajas en Outland, por ejemplo, sin que tengas que estar mirando.',
        'Juega limpio: espera a que termine la pelea, respeta la espera del juego entre cambios, no sale del Centro, de una casa, de un jefe ni del Safari, y solo cambia por una hunt que de verdad sea mejor. Una hunt que elijas a mano se queda hasta que el bono vuelva a cruzar el %. Cada cambio aparece en el historial de la cuenta.',
        'En las hunts de Outland, la cuenta se queda siempre en la Outland más alta que permite su nivel: las mismas hunts, más drops raros. ¿Subiste de nivel y se liberó la siguiente? Sube en segundos. ¿Moviste el selector sin querer? Vuelve a la mejor.',
        'La Configuración ahora se abre dentro de la ventana principal, en lugar del juego, en vez de en una ventana aparte. Haz clic en ⚙ otra vez o pulsa Esc para volver al juego.',
        'La hunt automática necesita la extensión /hunt instalada en un navegador de la PC, la misma que la app ya carga en cada slot.',
      ],
    },
  },
  {
    version: '0.31.0',
    date: '2026-12-08',
    notes: {
      pt: [
        'O lembrete de voto do IdleHub voltou a se atualizar. Às vezes o app ficava preso num status antigo: a contagem até o próximo voto parava, e depois de votar o cabeçalho continuava dizendo que já dava para votar.',
        'Quando a Twitch recusa os baús de bônus (o botão fica vermelho e nada entra), o app para de clicar à toa: depois de algumas recusas seguidas, tenta só um a cada 30 minutos e mostra um aviso. Assistir e resgatar continuam normalmente, e tudo volta ao normal no primeiro baú que funcionar.',
        'O lembrete da Prey fica certo em mais casos: se a conta for usada em outro lugar (celular, outro PC), ele some até o jogo voltar a conectar aqui, em vez de mostrar uma Prey que talvez já tenha sido feita. E o "Hoje não" vale para a conta, não para o slot: entrar com outra conta no mesmo slot mostra o lembrete dela.',
        'Os alertas no Discord foram removidos. Agora o app só se conecta às páginas que você abre e ao GitHub, para procurar atualizações.',
      ],
      en: [
        'The IdleHub vote reminder updates again. Sometimes the app got stuck on an old status: the countdown to the next vote stopped, and after voting the header kept saying you could vote.',
        'When Twitch refuses the bonus chests (the button turns red and nothing is added), the app stops clicking for nothing: after a few refusals in a row it tries only one every 30 minutes and shows a warning. Watching and redeeming go on as usual, and everything goes back to normal with the first chest that works.',
        'The Prey reminder is right in more cases: if the account is used somewhere else (phone, another PC), it hides until the game connects here again, instead of showing a Prey that may already be done. And "Not today" is for the account, not the slot: logging another account into the same slot shows its reminder.',
        'Discord alerts were removed. The app now only connects to the pages you open and to GitHub, to look for updates.',
      ],
      es: [
        'El recordatorio de voto de IdleHub vuelve a actualizarse. A veces la app se quedaba con un estado viejo: la cuenta regresiva hasta el próximo voto se detenía y, después de votar, el encabezado seguía diciendo que ya se podía votar.',
        'Cuando Twitch rechaza los cofres de bono (el botón se pone rojo y no se suma nada), la app deja de hacer clic en vano: tras algunos rechazos seguidos, prueba solo uno cada 30 minutos y muestra un aviso. Mirar y canjear siguen como siempre, y todo vuelve a la normalidad con el primer cofre que funcione.',
        'El recordatorio del Prey acierta en más casos: si la cuenta se usa en otro lugar (celular, otra PC), se oculta hasta que el juego vuelva a conectarse aquí, en vez de mostrar un Prey que quizá ya se hizo. Y "Hoy no" vale para la cuenta, no para el slot: entrar con otra cuenta en el mismo slot muestra su recordatorio.',
        'Se quitaron las alertas de Discord. Ahora la app solo se conecta a las páginas que abres y a GitHub, para buscar actualizaciones.',
      ],
    },
  },
  {
    version: '0.30.2',
    date: '2026-12-03',
    notes: {
      pt: [
        'As lives em segundo plano pesam muito menos: continuam tocando e contando, mas o vídeo não é mais desenhado sem ninguém ver. O app usa menos CPU e deixa a placa de vídeo quase toda livre, com a janela aberta ou minimizada. Ao abrir uma live, a imagem aparece normalmente.',
        'As lives da Twitch em segundo plano usam um player menor e gastam menos memória de vídeo, principalmente com a janela em tela cheia.',
        'No modo economia, a Pokébola e o desenho da TV ficam parados, e o painel só se atualiza com a janela aberta. Ao voltar, os dados aparecem em um ou dois segundos.',
      ],
      en: [
        'Background streams are much lighter: they keep playing and counting, but the video is no longer drawn with nobody watching. The app uses less CPU and leaves the graphics card almost entirely free, with the window open or minimized. Open a stream and its picture shows as usual.',
        'Twitch streams in the background use a smaller player and take less video memory, mostly with the window maximized.',
        'In economy mode the Pokéball and the TV drawing stand still, and the screen only updates while the window is open. When you come back, the data shows within a second or two.',
      ],
      es: [
        'Los streams en segundo plano pesan mucho menos: siguen reproduciéndose y contando, pero el video ya no se dibuja si nadie lo ve. La app usa menos CPU y deja la tarjeta gráfica casi libre, con la ventana abierta o minimizada. Al abrir un stream, la imagen aparece como siempre.',
        'Los streams de Twitch en segundo plano usan un reproductor más pequeño y gastan menos memoria de video, sobre todo con la ventana maximizada.',
        'En el modo economía, la Pokébola y el dibujo de la TV quedan quietos, y la pantalla solo se actualiza con la ventana abierta. Al volver, los datos aparecen en uno o dos segundos.',
      ],
    },
  },
  {
    version: '0.30.1',
    date: '2026-12-02',
    notes: {
      pt: [
        'Com "Manter atualizada pelo jogo" ligado, um canal que sai da lista de parceiros do jogo agora sai também da sua lista de prioridade. Antes ele continuava sendo aberto e ocupava uma das lives sem dar bônus. Canais que você colocou à mão e nunca foram parceiros continuam na lista.',
        'O histórico de cada conta avisa quando um canal sai da lista.',
      ],
      en: [
        'With "Keep updated from the game" on, a channel that leaves the game\'s partner list now leaves your priority list too. Before, it kept being opened and took one of the streams without giving any bonus. Channels you added by hand that were never partners stay on the list.',
        'Each account\'s activity log says when a channel leaves the list.',
      ],
      es: [
        'Con "Mantener actualizada desde el juego" activado, un canal que sale de la lista de canales asociados del juego ahora sale también de tu lista de prioridad. Antes seguía abriéndose y ocupaba uno de los streams sin dar ningún bono. Los canales que agregaste a mano y nunca fueron asociados siguen en la lista.',
        'El historial de cada cuenta avisa cuando un canal sale de la lista.',
      ],
    },
  },
  {
    version: '0.30.0',
    date: '2026-12-01',
    notes: {
      pt: [
        'A Análise do time agora abre na tela principal, no lugar dos jogos, com muito mais espaço. A Pokébola abre e fecha; o ✕, o Esc, o nome de uma conta, o ECO ou o + SLOT voltam para os jogos. Enquanto ela está aberta, os jogos dormem como quando você olha outra conta.',
        'Novo Resumo: um cartão por conta com o Pokémon mais forte agora (o Poder que o jogo mostra, para ginásios e chefes), o melhor para upar (quem fica mais forte depois de upar e evoluir, com todos comparados no mesmo nível) e quem está lutando. O Ranking com todas as contas juntas saiu.',
        'Ícones dos Pokémon, com o sprite do próprio jogo, no Resumo e nas abas de cada conta.',
        'Nas abas de cada conta, o Time sempre aparece (mesmo abaixo da Nota mínima), "Poder agora" mostra o número do jogo e o resto vem ordenado por quem vale mais a pena upar. Um aviso aparece quando a lista de uma conta tem mais de um dia.',
        'O app agora percebe quando o jogo de uma conta trava ou para de responder: aparece "O jogo parou de responder" no slot, no modo economia e no Discord, e o ⟳ abre o jogo de novo.',
        'Se o navegador de uma conta fechar sozinho, o app reabre o jogo e as lives dela em poucos segundos. Antes, as lives ficavam paradas sem aviso até o app ser reiniciado.',
        'Correções: fechar um slot e abrir outra conta no mesmo número não mostra mais os Pokémon da conta antiga; mudar o modo de um slot, quando falha, volta ao modo anterior em vez de deixar o slot vazio; o app não entra mais num ciclo de reinícios quando o WebView2 está com problema.',
      ],
      en: [
        'Team analysis now opens in the main window, in place of the games, with much more room. The Pokéball opens and closes it; ✕, Esc, an account\'s name, ECO or + SLOT go back to the games. While it\'s open, the games sleep as when you look at another account.',
        'New Summary: a card per account with the strongest Pokémon now (the Power the game shows, for gyms and bosses), the best to level (who ends up strongest after leveling and evolving, everyone compared at the same level) and who\'s fighting. The Ranking with every account together is gone.',
        'Pokémon icons, with the game\'s own sprite, in the Summary and in each account\'s tab.',
        'In each account\'s tab the Team always shows (even below the minimum Score), "Power now" shows the game\'s number and the rest is sorted by who is most worth leveling. A note shows when an account\'s list is more than a day old.',
        'The app now notices when an account\'s game freezes or stops responding: "The game stopped responding" shows on the slot, in economy mode and on Discord, and ⟳ opens the game again.',
        'If an account\'s browser closes by itself, the app reopens its game and streams within seconds. Before, the streams stayed stopped with no warning until the app was restarted.',
        'Fixes: closing a slot and opening another account under the same number no longer shows the old account\'s Pokémon; changing a slot\'s mode, when it fails, goes back to the previous mode instead of leaving the slot empty; the app no longer gets stuck restarting over and over when WebView2 is broken.',
      ],
      es: [
        'El Análisis del equipo ahora se abre en la ventana principal, en lugar de los juegos, con mucho más espacio. La Pokébola lo abre y lo cierra; ✕, Esc, el nombre de una cuenta, ECO o + SLOT vuelven a los juegos. Mientras está abierto, los juegos duermen como cuando miras otra cuenta.',
        'Nuevo Resumen: una tarjeta por cuenta con el Pokémon más fuerte ahora (el Poder que muestra el juego, para gimnasios y jefes), el mejor para subir de nivel (quien queda más fuerte después de subir y evolucionar, todos comparados al mismo nivel) y quién está luchando. El Ranking con todas las cuentas juntas se fue.',
        'Íconos de los Pokémon, con el sprite del propio juego, en el Resumen y en la pestaña de cada cuenta.',
        'En la pestaña de cada cuenta el Equipo siempre aparece (aun debajo de la Nota mínima), "Poder ahora" muestra el número del juego y el resto se ordena por quién más vale la pena subir. Aparece un aviso cuando la lista de una cuenta tiene más de un día.',
        'La app ahora nota cuando el juego de una cuenta se traba o deja de responder: aparece "El juego dejó de responder" en el slot, en el modo ahorro y en Discord, y ⟳ abre el juego de nuevo.',
        'Si el navegador de una cuenta se cierra solo, la app vuelve a abrir su juego y sus streams en pocos segundos. Antes, los streams quedaban parados sin aviso hasta reiniciar la app.',
        'Correcciones: cerrar un slot y abrir otra cuenta con el mismo número ya no muestra los Pokémon de la cuenta anterior; cambiar el modo de un slot, cuando falla, vuelve al modo anterior en vez de dejar el slot vacío; la app ya no queda reiniciándose una y otra vez cuando WebView2 tiene un problema.',
      ],
    },
  },
  {
    version: '0.29.0',
    date: '2026-11-30',
    notes: {
      pt: [
        'Uma conta na tela por vez: o modo grade saiu. Troque de conta pelos nomes na barra de cima ou com Ctrl+1 a Ctrl+4. O botão GRID, as barras de redimensionar, ⚙ → Layout e o atalho Ctrl+G foram removidos.',
        'Contas fora da tela dormem: alguns segundos depois que um jogo sai da tela (outra conta na frente, uma live na frente dele, o app minimizado ou na bandeja), ele entra no Modo ULTRA Economia do próprio jogo e passa a usar menos memória. Volta sozinho assim que aparece. A caça, os bônus e os números do painel continuam atualizando.',
        'Num PC com 3 contas e o app minimizado, a CPU caiu de cerca de 25% para 16%, a memória de cerca de 14 GB para 9–10 GB e a memória de vídeo cerca de 300 MB.',
        'Sair do modo economia agora é na hora: aparece a conta que estava na tela, sem a tela de carregamento.',
        'Minimizado, o app não volta mais para a tela sozinho quando você minimiza outra janela ou usa "minimizar tudo". O botão dele na barra de tarefas continua trazendo o app de volta (enquanto minimizado, ele mostra só o ícone, sem a prévia).',
        'Em janelas estreitas, os nomes das contas na barra de cima encolhem em vez de sumir.',
      ],
      en: [
        'One account on screen at a time: grid mode is gone. Switch accounts with their names on the top bar or Ctrl+1 to Ctrl+4. The GRID button, the resize bars, ⚙ → Layout and the Ctrl+G shortcut were removed.',
        'Accounts out of sight sleep: a few seconds after a game leaves the screen (another account in front, a stream in front of it, the app minimized or in the tray), it goes into the game\'s own ULTRA Battery Saver and uses less memory. It wakes by itself as soon as it shows. Hunting, bonuses and the panel\'s numbers keep updating.',
        'On a PC with 3 accounts and the app minimized, CPU went from about 25% to 16%, memory from about 14 GB to 9–10 GB, and video memory down by about 300 MB.',
        'Leaving economy mode is now instant: the account that was on screen shows, with no loading screen.',
        'Minimized, the app no longer pops back on screen when you minimize another window or use "minimize all". Its taskbar button still brings it back (while minimized it shows only the icon, no preview).',
        'In narrow windows, the account names on the top bar shrink instead of disappearing.',
      ],
      es: [
        'Una cuenta en pantalla a la vez: el modo cuadrícula se fue. Cambia de cuenta con los nombres en la barra superior o con Ctrl+1 a Ctrl+4. Se quitaron el botón GRID, las barras para redimensionar, ⚙ → Diseño y el atajo Ctrl+G.',
        'Las cuentas fuera de la pantalla duermen: unos segundos después de que un juego sale de la pantalla (otra cuenta delante, un stream delante de él, la app minimizada o en la bandeja), entra en el Modo ULTRA Ahorro del propio juego y usa menos memoria. Vuelve solo apenas aparece. La caza, los bonos y los números del panel siguen actualizándose.',
        'En una PC con 3 cuentas y la app minimizada, la CPU bajó de cerca de 25% a 16%, la memoria de cerca de 14 GB a 9–10 GB y la memoria de video unos 300 MB.',
        'Salir del modo ahorro ahora es al instante: aparece la cuenta que estaba en pantalla, sin la pantalla de carga.',
        'Minimizada, la app ya no vuelve sola a la pantalla cuando minimizas otra ventana o usas "minimizar todo". Su botón en la barra de tareas la sigue trayendo de vuelta (minimizada muestra solo el ícono, sin la vista previa).',
        'En ventanas angostas, los nombres de las cuentas en la barra superior se achican en vez de desaparecer.',
      ],
    },
  },
  {
    version: '0.28.0',
    date: '2026-11-26',
    notes: {
      pt: [
        'Modo economia mais leve: as contas escondidas agora usam o Modo ULTRA Economia do próprio jogo, que tira da tela tudo do jogo e para de redesenhar. Cada jogo escondido passou de cerca de um terço de um núcleo da CPU para quase nada. A caça, os bônus e os números do painel continuam atualizando.',
        'Ao sair do modo economia, um loading traz as contas de volta uma de cada vez, para o PC não travar. Se mudar de ideia, "Continuar no modo economia" volta para lá.',
        'O app só liga e desliga o que ele mesmo ligou: se você ligou a Economia ou o ULTRA do jogo por conta própria, eles ficam como estão.',
        'Bônus separado por plataforma: no modo Fixo, cada conta escolhe um bônus para a Twitch e outro para a Kick (os pontos e os tempos de cada uma são separados). No modo Metas, dá para desligar uma das plataformas.',
      ],
      en: [
        'Lighter economy mode: hidden accounts now use the game\'s own ULTRA Battery Saver, which takes the whole game off the screen and stops redrawing it. Each hidden game went from about a third of a CPU core to almost nothing. Hunting, bonuses and the panel\'s numbers keep updating.',
        'Leaving economy mode, a loading screen brings the accounts back one at a time, so the PC doesn\'t freeze. Changed your mind? "Stay in economy mode" goes back.',
        'The app only turns off what it turned on: a Battery Saver or ULTRA you turned on yourself in the game stays as it is.',
        'Bonus per platform: in Fixed mode each account picks one bonus for Twitch and another for Kick (their points and bonus times are separate). In Goals mode, either platform can be turned off.',
      ],
      es: [
        'Modo ahorro más liviano: las cuentas ocultas ahora usan el Modo ULTRA Ahorro del propio juego, que saca todo el juego de la pantalla y deja de redibujarlo. Cada juego oculto pasó de cerca de un tercio de un núcleo de la CPU a casi nada. La caza, los bonos y los números del panel siguen actualizándose.',
        'Al salir del modo ahorro, una pantalla de carga trae las cuentas de vuelta una a la vez, para que la PC no se trabe. ¿Cambiaste de idea? "Seguir en modo ahorro" vuelve.',
        'La app solo apaga lo que ella misma encendió: si encendiste el Ahorro o el ULTRA del juego por tu cuenta, quedan como están.',
        'Bono por plataforma: en el modo Fijo, cada cuenta elige un bono para Twitch y otro para Kick (sus puntos y tiempos son separados). En el modo Metas, se puede apagar una de las plataformas.',
      ],
    },
  },
  {
    version: '0.27.0',
    date: '2026-11-26',
    notes: {
      pt: [
        'Novo: Análise do time (a Pokébola ao lado do ⚙). Mostra a força de cada Pokémon das suas contas e o que ele vira ao evoluir, com as fórmulas do próprio jogo, para escolher quem vale a pena upar com o Exp. Share e os postos da Casa.',
        'Uma aba por conta, com Time, Coleção ★ e Depot separados, e um Ranking com todos de todas as contas, do mais forte ao mais fraco.',
        'Para cada Pokémon: a Nota agora e a Nota potencial (a melhor forma final ou Mega), o dano físico (ATK) e o especial (SP.ATK) com o IV que conta em cada um, Potência, Qualidade e IV com as cores do jogo, e todas as evoluções e Megas com o dano em cada uma.',
        'Filtros: o nível em que todos são comparados (1000 de início), a Nota final mínima (3,5 de início) e se as Megas contam.',
        'Os dados das espécies vêm do site do jogo e ficam guardados por um dia. A lista de cada conta atualiza sozinha enquanto o jogo do slot está aberto (slots "Só lives" não têm lista).',
      ],
      en: [
        'New: Team analysis (the Pokéball next to ⚙). It shows how strong each Pokémon in your accounts is and what it becomes when it evolves, with the game\'s own formulas, to pick who is worth leveling with Exp. Share and House posts.',
        'One tab per account, with Team, Collection ★ and Depot apart, and a Ranking with everyone from every account, strongest first.',
        'For each Pokémon: its Score now and its Score Potential (its best final form or Mega), its physical (ATK) and special (SP.ATK) damage with the IV that counts for each, Potency, Quality and IV in the game\'s colours, and every evolution and Mega with its damage there.',
        'Filters: the level everyone is compared at (1000 to start), the minimum final Score (3.5 to start) and whether Megas count.',
        'Species data comes from the game\'s site and is kept for a day. Each account\'s list updates by itself while the slot\'s game is open ("Streams only" slots have no list).',
      ],
      es: [
        'Nuevo: Análisis del equipo (la Pokébola al lado de ⚙). Muestra la fuerza de cada Pokémon de tus cuentas y en qué se convierte al evolucionar, con las fórmulas del propio juego, para elegir a quién vale la pena subir con el Exp. Share y los puestos de la Casa.',
        'Una pestaña por cuenta, con Equipo, Colección ★ y Depósito por separado, y un Ranking con todos los de todas las cuentas, del más fuerte al más débil.',
        'Para cada Pokémon: su Nota ahora y su Potencial de Nota (su mejor forma final o Mega), su daño físico (ATK) y especial (SP.ATK) con el IV que cuenta en cada uno, Potencia, Calidad e IV con los colores del juego, y todas sus evoluciones y Megas con el daño en cada una.',
        'Filtros: el nivel en que se comparan todos (1000 al inicio), la Nota final mínima (3,5 al inicio) y si cuentan las Megas.',
        'Los datos de las especies vienen del sitio del juego y se guardan por un día. La lista de cada cuenta se actualiza sola mientras el juego del slot está abierto (los slots "Solo streams" no tienen lista).',
      ],
    },
  },
  {
    version: '0.26.2',
    date: '2026-11-25',
    notes: {
      pt: [
        'Painel de estatísticas: depois de uma captura, o Pokémon capturado aparecia como se fosse o seu em campo (ex.: "Snover Lv 40 vs Snover"). Agora o painel segue o Pokémon que o jogo diz estar em campo, e as capturas não trocam mais ele.',
      ],
      en: [
        'Stats panel: after a catch, the Pokémon just caught showed as if it were yours on the field (e.g. "Snover Lv 40 vs Snover"). The panel now follows the Pokémon the game says is on the field, and catches no longer swap it.',
      ],
      es: [
        'Panel de estadísticas: después de una captura, el Pokémon recién capturado aparecía como si fuera el tuyo en campo (ej.: "Snover Lv 40 vs Snover"). Ahora el panel sigue al Pokémon que el juego dice que está en campo, y las capturas ya no lo cambian.',
      ],
    },
  },
  {
    version: '0.26.1',
    date: '2026-11-25',
    notes: {
      pt: [
        'Slots "Só lives" consertados: o slot ficava com a tela preta e sem cabeçalho (nem dava para renomear), e com um slot desses o app podia nem abrir na próxima vez. Agora, no lugar do jogo, aparece a lista das lives abertas dessa conta, com os pontos de canal dela em cada uma, da que tem mais para a que tem menos. Clique numa live para assistir ali mesmo; clicar de novo volta para a lista.',
        'Os slots Só lives não mostram mais tempos de bônus estimados: sem o jogo aqui, a conta saía errada sempre que um resgate era feito em outro lugar. Os tempos certos aparecem no jogo, no computador que roda ele.',
        'Ao fechar um slot, o que o jogo dele tinha informado (caçada, itens, bônus, voto, Prey) é apagado. Um slot novo no mesmo lugar começa limpo, e o modo economia não mostra mais os dados da conta antiga.',
        'Se um slot não conseguir abrir, o app abre mesmo assim com os outros, em vez de não abrir.',
      ],
      en: [
        'Streams-only slots fixed: the slot showed a black screen and no header (so it couldn\'t even be renamed), and with such a slot the app might not open the next time. Now, where the game would be, it lists that account\'s open streams with its channel points on each, most first. Click a stream to watch it right there; clicking again comes back to the list.',
        'Streams-only slots no longer show estimated bonus times: with no game here, they went wrong whenever a redeem was made elsewhere. The real times show in the game, on the computer that runs it.',
        'Closing a slot clears what its game had reported (hunt, items, bonuses, vote, Prey). A new slot in the same place starts clean, and economy mode no longer shows the old account\'s data.',
        'If a slot can\'t open, the app still opens with the others instead of not opening at all.',
      ],
      es: [
        'Slots "Solo streams" arreglados: el slot quedaba con la pantalla negra y sin encabezado (ni se podía renombrar), y con un slot así la app podía no abrir la próxima vez. Ahora, en lugar del juego, aparece la lista de los streams abiertos de esa cuenta, con sus puntos de canal en cada uno, de mayor a menor. Haz clic en un stream para verlo ahí mismo; hacer clic de nuevo vuelve a la lista.',
        'Los slots Solo streams ya no muestran tiempos de bono estimados: sin el juego aquí, la cuenta salía mal cada vez que se canjeaba en otro lado. Los tiempos reales se ven en el juego, en la computadora que lo corre.',
        'Al cerrar un slot, se borra lo que su juego había informado (caza, objetos, bonos, voto, Prey). Un slot nuevo en el mismo lugar empieza limpio, y el modo ahorro ya no muestra los datos de la cuenta anterior.',
        'Si un slot no puede abrir, la app abre igual con los demás en vez de no abrir.',
      ],
    },
  },
  {
    version: '0.26.0',
    date: '2026-11-25',
    notes: {
      pt: [
        'Slots "Só jogo": para uma conta que você quer só jogando, sem lives. Ao clicar em + SLOT agora são três opções: Jogo + lives (o normal), Só jogo e Só lives. Um slot Só jogo não abre lives da Twitch nem da Kick (nem baús ou resgates), então pesa menos no PC; os bônus que o jogo informa continuam aparecendo no cabeçalho e no modo economia.',
        'Em ⚙ → Contas, cada conta tem os três modos lado a lado para trocar quando quiser. Passar uma conta para Só jogo fecha as lives dela na hora, sem recarregar o jogo; voltar para Jogo + lives abre as lives de novo.',
        'O modo economia ficou mais compacto: em telas não muito altas (como Full HD com a janela maximizada), a Pokébola, o título e o botão ficam numa linha só, e os avisos de "Precisa de você" ocupam menos espaço. Assim quatro contas cabem sem rolar a tela.',
        'Trocar o modo de um slot em ⚙ → Contas não mostra mais uma mensagem de erro por engano.',
      ],
      en: [
        'Game-only slots: for an account you only want playing, with no streams. Clicking + SLOT now offers three choices: Game + streams (the usual), Game only and Streams only. A game-only slot opens no Twitch or Kick streams (and no chests or redeems), so it\'s lighter on the PC; the bonuses the game reports still show in its header and in economy mode.',
        'In ⚙ → Accounts, each account has the three modes side by side to switch at any time. Switching an account to Game only closes its streams right away, without reloading the game; going back to Game + streams opens them again.',
        'Economy mode is more compact: on screens that aren\'t very tall (like Full HD with the window maximized), the Poké Ball, the title and the button sit on one line, and the "Needs you" notices take less room. So four accounts fit without scrolling.',
        'Changing a slot\'s mode in ⚙ → Accounts no longer shows an error message by mistake.',
      ],
      es: [
        'Slots "Solo juego": para una cuenta que solo quieres jugando, sin streams. Al hacer clic en + SLOT ahora hay tres opciones: Juego + streams (lo normal), Solo juego y Solo streams. Un slot Solo juego no abre streams de Twitch ni de Kick (ni cofres ni canjes), así que pesa menos en la PC; los bonos que informa el juego se siguen mostrando en su encabezado y en el modo ahorro.',
        'En ⚙ → Cuentas, cada cuenta tiene los tres modos lado a lado para cambiar cuando quieras. Pasar una cuenta a Solo juego cierra sus streams al instante, sin recargar el juego; volver a Juego + streams los abre de nuevo.',
        'El modo ahorro quedó más compacto: en pantallas no muy altas (como Full HD con la ventana maximizada), la Poké Ball, el título y el botón quedan en una sola línea, y los avisos de "Te necesita" ocupan menos espacio. Así caben cuatro cuentas sin desplazarse.',
        'Cambiar el modo de un slot en ⚙ → Cuentas ya no muestra un mensaje de error por equivocación.',
      ],
    },
  },
  {
    version: '0.25.0',
    date: '2026-11-24',
    notes: {
      pt: [
        'Slots "Só lives": para uma conta que está com o jogo aberto em outro computador. Ao clicar em + SLOT, escolha entre Jogo + lives (o normal) e Só lives. Um slot Só lives não abre o jogo (abrir aqui também derrubaria o do outro PC): ele só roda as lives da Twitch e da Kick dessa conta, abre os baús e resgata os bônus, que chegam à conta do jogo pelo login da Twitch/Kick vinculado.',
        'Sem o jogo aqui, o app estima o tempo de cada bônus pelos resgates que ele mesmo faz (aparece com ≈). Por isso essas contas usam bônus fixo, sem metas, e ficam sem o lembrete de voto. Em ⚙ → Contas dá para trocar um slot entre os dois modos quando quiser, e no modo economia o card dele mostra uma TV transmitindo.',
      ],
      en: [
        'Streams-only slots: for an account whose game is open on another computer. Clicking + SLOT asks Game + streams (the usual) or Streams only. A streams-only slot doesn\'t open the game (opening it here too would log the other PC out): it only runs that account\'s Twitch and Kick streams, opens the chests and redeems the bonuses, which reach the game account through its linked Twitch/Kick login.',
        'With no game here, the app estimates each bonus\'s time from the redeems it makes itself (shown with ≈). So these accounts use a fixed bonus, no goals, and have no vote reminder. ⚙ → Accounts switches a slot between the two modes at any time, and in economy mode its card shows a broadcasting TV.',
      ],
      es: [
        'Slots "Solo streams": para una cuenta que tiene el juego abierto en otra computadora. Al hacer clic en + SLOT, elige entre Juego + streams (lo normal) y Solo streams. Un slot Solo streams no abre el juego (abrirlo aquí también cerraría el de la otra PC): solo corre los streams de Twitch y Kick de esa cuenta, abre los cofres y canjea los bonos, que llegan a la cuenta del juego por el login de Twitch/Kick vinculado.',
        'Sin el juego aquí, la app estima el tiempo de cada bono por los canjes que hace ella misma (aparece con ≈). Por eso esas cuentas usan bono fijo, sin metas, y no tienen el recordatorio de voto. En ⚙ → Cuentas puedes cambiar un slot entre los dos modos cuando quieras, y en el modo ahorro su tarjeta muestra una TV transmitiendo.',
      ],
    },
  },
  {
    version: '0.24.0',
    date: '2026-11-24',
    notes: {
      pt: [
        'Modo economia com todos os bônus de cada conta, e de onde vem cada um: VIP, boosts da loja, Twitch, Kick, guild, sacrifício, raid, eventos e a Prey do dia. Uma linha por efeito (XP, Captura, Lure, Loot e Prey), e cada fonte com o ícone, quanto dá e quanto tempo falta. O XP mostra o total como o jogo calcula (as fontes se multiplicam). Bônus acabando em menos de 15 minutos ficam em amarelo, e os pausados no Safari ficam apagados.',
        'Cada card mostra o seu Pokémon contra o selvagem, em miniatura (nome e nível ao passar o mouse), e o nível do treinador ao lado do nome da conta.',
        'Os cards ficam alinhados: os bônus, a caçada e os itens começam na mesma altura que no card ao lado, tenha a conta muitos bônus ou nenhum.',
      ],
      en: [
        'Economy mode shows every bonus of each account, and where each one comes from: VIP, shop boosts, Twitch, Kick, guild, sacrifice, raid, events and the day\'s Prey. One line per effect (XP, Capture, Lure, Loot and Prey), each source with its icon, how much it gives and the time left. XP shows the total as the game works it out (the sources multiply). Bonuses ending in under 15 minutes turn amber, and ones paused in the Safari are dimmed.',
        'Each card shows your Pokémon against the wild one, as small pictures (name and level when you hover), and the trainer level beside the account\'s name.',
        'The cards line up: bonuses, hunt and items start at the same height as in the card beside them, whether the account has many bonuses or none.',
      ],
      es: [
        'El modo ahorro muestra todos los bonos de cada cuenta, y de dónde viene cada uno: VIP, boosts de la tienda, Twitch, Kick, guild, sacrificio, raid, eventos y la Prey del día. Una línea por efecto (XP, Captura, Lure, Loot y Prey), y cada fuente con su icono, cuánto da y cuánto tiempo le queda. El XP muestra el total como lo calcula el juego (las fuentes se multiplican). Los bonos que terminan en menos de 15 minutos se ponen en ámbar, y los pausados en el Safari quedan atenuados.',
        'Cada tarjeta muestra tu Pokémon contra el salvaje, en miniatura (nombre y nivel al pasar el ratón), y el nivel del entrenador junto al nombre de la cuenta.',
        'Las tarjetas quedan alineadas: los bonos, la caza y los objetos empiezan a la misma altura que en la tarjeta de al lado, tenga la cuenta muchos bonos o ninguno.',
      ],
    },
  },
  {
    version: '0.23.0',
    date: '2026-11-24',
    notes: {
      pt: [
        'Modo economia mais completo: cada conta ganha um card com o que ela está fazendo. Mostra se está caçando (e onde), parada ou desconectada, o nível do treinador, o gold com o lucro por hora e todas as Pokébolas, poções e revives que ela tem, separados por tipo. Os itens marcados para uso automático aparecem primeiro, na ordem em que o jogo usa; os outros ficam apagados. As contas ficam lado a lado, sem precisar rolar.',
        'Os itens aparecem só com o ícone do jogo, no modo economia e na análise da caçada. O nome aparece ao passar o mouse.',
      ],
      en: [
        'Fuller economy mode: each account gets a card with what it\'s doing. It shows whether it\'s hunting (and where), stopped or disconnected, the trainer level, the gold with the profit per hour and every Poké Ball, potion and revive it has, by kind. The items ticked for automatic use come first, in the order the game uses them; the rest are dimmed. The accounts sit side by side, with no scrolling.',
        'Items show just the game\'s icon, in economy mode and in the hunt analysis. The name shows when you hover over it.',
      ],
      es: [
        'Modo ahorro más completo: cada cuenta tiene una tarjeta con lo que está haciendo. Muestra si está cazando (y dónde), parada o desconectada, el nivel del entrenador, el oro con la ganancia por hora y todas las Poké Balls, pociones y revivir que tiene, por tipo. Los objetos marcados para uso automático salen primero, en el orden en que el juego los usa; los demás quedan atenuados. Las cuentas quedan lado a lado, sin tener que desplazarse.',
        'Los objetos se muestran solo con el icono del juego, en el modo ahorro y en el análisis de la caza. El nombre aparece al pasar el ratón.',
      ],
    },
  },
  {
    version: '0.22.2',
    date: '2026-11-24',
    notes: {
      pt: [
        'Corrigido: com o app minimizado, minimizar outro programa às vezes fazia o Multiview voltar para a tela sozinho. Agora ele só volta quando você pede: pelo botão na barra de tarefas, pelo Alt+Tab ou pelo ícone da bandeja.',
        'No modo economia, cada conta mostra quantas lives tem abertas na Twitch e na Kick, com o logo de cada uma.',
      ],
      en: [
        'Fixed: with the app minimized, minimizing another program sometimes brought Multiview back on screen by itself. It now only comes back when you ask: its taskbar button, Alt+Tab or the tray icon.',
        'In economy mode, each account shows how many Twitch and Kick streams it has open, with each one\'s logo.',
      ],
      es: [
        'Corregido: con la app minimizada, minimizar otro programa a veces hacía que Multiview volviera a la pantalla solo. Ahora solo vuelve cuando lo pides: con su botón en la barra de tareas, Alt+Tab o el icono de la bandeja.',
        'En el modo ahorro, cada cuenta muestra cuántos streams tiene abiertos en Twitch y en Kick, con el logo de cada uno.',
      ],
    },
  },
  {
    version: '0.22.1',
    date: '2026-11-24',
    notes: {
      pt: [
        'Corrigido: em redes de empresa, faculdade ou com antivírus que inspeciona o HTTPS, o app não conseguia ver quais canais da Twitch estavam ao vivo, e as lives nunca eram abertas nem trocadas. Agora ele confia nos mesmos certificados que o Windows e o navegador.',
        'Se o app não conseguir checar as lives da Twitch ou da Kick, agora ele avisa: um ⚠ vermelho na barra de cima (clique para checar de novo), um aviso no modo economia e uma linha no registro de atividades de cada conta. Antes, nada aparecia e as lives simplesmente paravam.',
      ],
      en: [
        'Fixed: on company or school networks, or with an antivirus that inspects HTTPS, the app couldn\x27t tell which Twitch channels were live, so their streams were never opened or swapped. It now trusts the same certificates as Windows and the browser.',
        'If the app can\x27t check the Twitch or Kick lives, it now says so: a red ⚠ in the top bar (click to check again), a notice in economy mode and a line in each account\x27s activity log. Before, nothing showed up and the streams just stopped.',
      ],
      es: [
        'Corregido: en redes de empresa o de universidad, o con un antivirus que inspecciona el HTTPS, la app no podía ver qué canales de Twitch estaban en vivo, y los streams nunca se abrían ni se cambiaban. Ahora confía en los mismos certificados que Windows y el navegador.',
        'Si la app no puede comprobar los streams de Twitch o de Kick, ahora avisa: un ⚠ rojo en la barra de arriba (haz clic para comprobar de nuevo), un aviso en el modo ahorro y una línea en el registro de actividad de cada cuenta. Antes no aparecía nada y los streams simplemente se detenían.',
      ],
    },
  },
  {
    version: '0.22.0',
    date: '2026-11-24',
    notes: {
      pt: [
        'O app agora guarda um registro do que faz (lives abertas e fechadas, recargas, erros e travamentos) em um arquivo no seu PC, que nunca é enviado a lugar nenhum. Se algo der errado, vá em ⚙ → Sobre → Copiar diagnóstico e cole no Discord ou numa issue do GitHub: ele traz as versões do app, do Windows e do WebView2 e as últimas linhas do registro, sem senhas, cookies, tokens ou o seu nome de usuário. O botão Abrir pasta de logs mostra o arquivo completo.',
      ],
      en: [
        'The app now keeps a log of what it does (streams opened and closed, reloads, errors and crashes) in a file on your PC that is never sent anywhere. If something goes wrong, go to ⚙ → About → Copy diagnostic and paste it on Discord or in a GitHub issue: it has the app, Windows and WebView2 versions and the last lines of the log, with no passwords, cookies, tokens or your user name. Open the logs folder shows the whole file.',
      ],
      es: [
        'La app ahora guarda un registro de lo que hace (streams abiertos y cerrados, recargas, errores y cierres inesperados) en un archivo en tu PC que nunca se envía a ningún lado. Si algo sale mal, ve a ⚙ → Acerca de → Copiar diagnóstico y pégalo en Discord o en un issue de GitHub: trae las versiones de la app, de Windows y de WebView2 y las últimas líneas del registro, sin contraseñas, cookies, tokens ni tu nombre de usuario. Abrir carpeta de registros muestra el archivo completo.',
      ],
    },
  },
  {
    version: '0.21.1',
    date: '2026-11-24',
    notes: {
      pt: [
        'Quando o Windows atualiza o WebView2 (o navegador que roda as contas, normalmente de madrugada), o app se reinicia sozinho para usar a versão nova. Antes, depois dessa atualização, as lives que caíam não eram reabertas e as Settings davam erro ao abrir. As lives abertas são salvas, e se o app estava na bandeja ou minimizado, ele volta do mesmo jeito, sem aparecer na tela.',
      ],
      en: [
        'When Windows updates WebView2 (the browser that runs the accounts, usually at night), the app now restarts by itself to use the new version. Until now, after such an update, streams that ended weren\'t replaced and Settings failed to open. The open streams are saved, and if the app was in the tray or minimized, it comes back the same way, without showing up on screen.',
      ],
      es: [
        'Cuando Windows actualiza WebView2 (el navegador que ejecuta las cuentas, normalmente de madrugada), la app ahora se reinicia sola para usar la versión nueva. Antes, tras esa actualización, los streams que terminaban no se reemplazaban y Ajustes daba error al abrir. Los streams abiertos se guardan, y si la app estaba en la bandeja o minimizada, vuelve igual, sin aparecer en pantalla.',
      ],
    },
  },
  {
    version: '0.21.0',
    date: '2026-11-23',
    notes: {
      pt: [
        'Modo economia mais leve: ao esconder as contas, o app também liga o Battery Saver do próprio jogo em cada uma (e desliga quando você sai). Se você já usava o Battery Saver em alguma conta, ela continua como estava.',
        'Páginas que incham em sessões longas recarregam sozinhas: quando uma live ou o jogo passa do dobro da memória normal, a página recarrega (nunca a live na tela nem o jogo em tela cheia).',
        'Prey do dia: botão "Hoje não" para esconder o aviso até as 18:00 quando nenhum dos 9 vale a pena.',
        'Cada release agora traz o arquivo SHA256SUMS.txt para conferir os downloads, e o repositório ganhou o SECURITY.md, que explica o que o app faz com as suas contas.',
      ],
      en: [
        'Lighter economy mode: while it hides the accounts, the app also turns on the game\'s own Battery Saver in each one (and turns it off when you leave). An account where you already used the Battery Saver stays as it was.',
        'Pages that swell over long sessions reload by themselves: when a stream or the game passes twice its normal memory, the page reloads (never the stream on screen or the fullscreen game).',
        'Daily Prey: a "Not today" button hides the reminder until 18:00 when none of the 9 is worth it.',
        'Every release now has a SHA256SUMS.txt to check the downloads, and the repository has a SECURITY.md that explains what the app does with your accounts.',
      ],
      es: [
        'Modo ahorro más ligero: al ocultar las cuentas, la app también activa el Battery Saver del propio juego en cada una (y lo desactiva al salir). Si ya usabas el Battery Saver en alguna cuenta, sigue como estaba.',
        'Las páginas que se inflan en sesiones largas se recargan solas: cuando un stream o el juego pasa del doble de su memoria normal, la página se recarga (nunca el stream en pantalla ni el juego en pantalla completa).',
        'Prey del día: botón "Hoy no" para ocultar el aviso hasta las 18:00 cuando ninguno de los 9 vale la pena.',
        'Cada versión ahora trae el archivo SHA256SUMS.txt para comprobar las descargas, y el repositorio tiene un SECURITY.md que explica qué hace la app con tus cuentas.',
      ],
    },
  },
  {
    version: '0.20.0',
    date: '2026-11-23',
    notes: {
      pt: [
        'Prey do dia: o app avisa quando a roletada grátis do Prey está liberada (renova às 18:00 de Brasília) ou quando a conta roletou mas não escolheu o Pokémon. O aviso aparece no cabeçalho do slot, no modo economia, nas Tarefas diárias e, se quiser, no Discord.',
        'Card "Prey do dia" no painel de estatísticas: o Pokémon escolhido de cada cartela, o bônus com as estrelas e o efeito, e se a conta está caçando ele agora (o bônus só vale na hunt onde ele aparece).',
      ],
      en: [
        'Daily Prey: the app tells you when the free Prey roll is ready (it renews at 18:00 Brasília) or when an account rolled but didn\'t pick the Pokémon. It shows on the slot header, in economy mode, in Daily chores and, if you want, on Discord.',
        '"Daily Prey" card in the stats panel: each card\'s picked Pokémon, its bonus with the stars and the effect, and whether the account is hunting it right now (the bonus only works in a hunt where it spawns).',
      ],
      es: [
        'Prey del día: la app avisa cuando la tirada gratis del Prey está disponible (se renueva a las 18:00 de Brasilia) o cuando una cuenta giró pero no eligió el Pokémon. El aviso aparece en la cabecera del slot, en el modo ahorro, en Tareas diarias y, si quieres, en Discord.',
        'Tarjeta "Prey del día" en el panel de estadísticas: el Pokémon elegido de cada cartilla, su bono con las estrellas y el efecto, y si la cuenta lo está cazando ahora (el bono solo sirve en una hunt donde aparece).',
      ],
    },
  },
  {
    version: '0.19.1',
    date: '2026-11-23',
    notes: {
      pt: [
        'O app não volta mais sozinho para a tela quando está minimizado ou na bandeja: as lives que ele abre ou troca em segundo plano não tiram mais a janela de lá.',
        'Removida a opção "Um navegador para todas as contas": com as lives abertas, ela economizava só cerca de 250 MB (não 1 GB, como dizia a 0.19.0). Quem ligou volta para um navegador por conta, com os logins de antes de ligar, e a pasta que ela usava é apagada.',
        'Settings: os cards de Atalhos, Discord e Sobre não encostam mais um no outro, e os da aba Geral ficam alinhados no topo.',
      ],
      en: [
        'The app no longer comes back on screen by itself while minimized or in the tray: streams it opens or swaps in the background don\'t pull the window back anymore.',
        'Removed the "One browser for all accounts" option: with the streams open it only saved about 250 MB (not 1 GB, as 0.19.0 said). If you turned it on, each account goes back to its own browser with the logins it had before, and the folder the option used is deleted.',
        'Settings: the Shortcuts, Discord and About cards no longer touch each other, and the General cards keep their content at the top.',
      ],
      es: [
        'La app ya no vuelve sola a la pantalla cuando está minimizada o en la bandeja: los streams que abre o cambia en segundo plano ya no traen la ventana de vuelta.',
        'Se quitó la opción "Un navegador para todas las cuentas": con los streams abiertos solo ahorraba cerca de 250 MB (no 1 GB, como decía la 0.19.0). Si la activaste, cada cuenta vuelve a su propio navegador con las sesiones que tenía antes, y se borra la carpeta que usaba.',
        'Ajustes: las tarjetas de Atajos, Discord y Acerca de ya no se tocan, y las de General mantienen su contenido arriba.',
      ],
    },
  },
  {
    version: '0.19.0',
    date: '2026-11-23',
    notes: {
      pt: [
        'Alertas no Discord (⚙ → Discord): cole o webhook de um canal e receba shinies, conta que caiu do jogo, live que o app não conseguiu resolver, voto do IdleHub liberado e um relatório diário na hora que quiser.',
        'Nova opção para PCs com pouca memória (⚙ → Geral → Memória): um navegador para todas as contas, cerca de 1 GB a menos de RAM. Vem desligada; ao ligar, as contas precisam entrar de novo (os logins atuais ficam guardados e voltam se desligar).',
        'Golden Potion e outros itens do jogo agora aparecem com nome e ícone na análise da hunt.',
        'O contorno do slot em tela cheia encosta no painel de estatísticas, e o painel não tem mais o botão GRID.',
      ],
      en: [
        'Discord alerts (⚙ → Discord): paste a channel\'s webhook and get shinies, an account dropped from the game, a stream the app couldn\'t fix, IdleHub votes ready and a daily report at the hour you pick.',
        'New option for PCs short on memory (⚙ → General → Memory): one browser for all accounts, about 1 GB less RAM. Off by default; turning it on means logging in again (the current logins are kept and come back if you turn it off).',
        'Golden Potion and other game items now show with their name and icon in the hunt analysis.',
        'The fullscreen slot\'s outline now meets the stats panel, and the panel no longer has the GRID button.',
      ],
      es: [
        'Alertas en Discord (⚙ → Discord): pega el webhook de un canal y recibe shinies, cuentas que se cayeron del juego, streams que la app no pudo arreglar, votos de IdleHub disponibles y un informe diario a la hora que elijas.',
        'Nueva opción para PCs con poca memoria (⚙ → General → Memoria): un navegador para todas las cuentas, cerca de 1 GB menos de RAM. Viene desactivada; al activarla hay que iniciar sesión de nuevo (las sesiones actuales se guardan y vuelven si la desactivas).',
        'Golden Potion y otros ítems del juego ahora aparecen con nombre e ícono en el análisis de la hunt.',
        'El contorno del slot en pantalla completa ahora llega al panel de estadísticas, y el panel ya no tiene el botón GRID.',
      ],
    },
  },
  {
    version: '0.18.1',
    date: '2026-11-23',
    notes: {
      pt: [
        'Ícones do próprio jogo na análise da hunt: bolas, poções e revives nos suprimentos, e moeda, XP, poção e bola nos números.',
        'O botão de atualizar aparece sozinho: o app procura versão nova a cada 30 minutos (antes, a cada 6 horas) e, com a barra de cima escondida, o ⬆ aparece no cabeçalho do canto.',
      ],
      en: [
        'The game\'s own icons in the hunt analysis: balls, potions and revives in the supplies, and coin, XP, potion and ball on the numbers.',
        'The update button shows up by itself: the app looks for a new version every 30 minutes (it used to be every 6 hours) and, with the top bar hidden, the ⬆ shows on the corner header.',
      ],
      es: [
        'Íconos del propio juego en el análisis de la hunt: balls, pociones y revivir en los suministros, y moneda, XP, poción y ball en los números.',
        'El botón de actualizar aparece solo: la app busca una versión nueva cada 30 minutos (antes, cada 6 horas) y, con la barra superior oculta, el ⬆ aparece en la cabecera de la esquina.',
      ],
    },
  },
  {
    version: '0.18.0',
    date: '2026-11-23',
    notes: {
      pt: [
        'Aviso quando o jogo de uma conta cai: logada em outro lugar, sem conexão por mais de 1 minuto ou sem login no jogo. Aparece como ⚠ Jogo no cabeçalho do slot, no modo economia e no painel, com botão para recarregar.',
        'Análise da hunt com as sprites do próprio jogo: seu Pokémon contra o selvagem.',
        'Barras de experiência do Treinador e do Pokémon, com o % do nível e o tempo até o próximo.',
        'Shinies da sessão: cada shiny visto, capturado ou que fugiu, com sprite e horário.',
      ],
      en: [
        'A warning when an account\'s game drops out: logged in somewhere else, disconnected for over a minute, or not logged in to the game. It shows as ⚠ Game on the slot header, in economy mode and in the panel, with a button to reload.',
        'Hunt analysis with the game\'s own sprites: your Pokémon vs the wild one.',
        'Experience bars for the Trainer and the Pokémon, with the % of the level and the time to the next one.',
        'Shinies this session: each shiny seen, caught or fled, with its sprite and time.',
      ],
      es: [
        'Aviso cuando el juego de una cuenta se cae: sesión iniciada en otro lugar, sin conexión por más de 1 minuto o sin sesión en el juego. Aparece como ⚠ Juego en la cabecera del slot, en el modo ahorro y en el panel, con un botón para recargar.',
        'Análisis de la hunt con los sprites del propio juego: tu Pokémon contra el salvaje.',
        'Barras de experiencia del Entrenador y del Pokémon, con el % del nivel y el tiempo hasta el siguiente.',
        'Shinies de la sesión: cada shiny visto, capturado o que huyó, con su sprite y hora.',
      ],
    },
  },
  {
    version: '0.17.1',
    date: '2026-11-23',
    notes: {
      pt: [
        'Menos memória: as lives do mesmo site em cada conta agora dividem um processo do navegador. No teste com 4 contas e 40 lives, o app caiu de ~12,2 GB para ~7,2 GB de RAM, com a CPU igual.',
      ],
      en: [
        'Less memory: each account\'s streams from the same site now share one browser process. In a test with 4 accounts and 40 streams, the app went from ~12.2 GB to ~7.2 GB of RAM, with the same CPU.',
      ],
      es: [
        'Menos memoria: los streams del mismo sitio de cada cuenta ahora comparten un proceso del navegador. En una prueba con 4 cuentas y 40 streams, la app bajó de ~12,2 GB a ~7,2 GB de RAM, con la misma CPU.',
      ],
    },
  },
  {
    version: '0.17.0',
    date: '2026-11-23',
    notes: {
      pt: [
        'Versão experimental para Linux (.deb e AppImage), com jogos, lives, modo economia, logins e atalhos. No Linux a extensão /hunt não está disponível.',
      ],
      en: [
        'Experimental Linux version (.deb and AppImage), with games, streams, economy mode, logins and shortcuts. The /hunt extension isn\'t available on Linux.',
      ],
      es: [
        'Versión experimental para Linux (.deb y AppImage), con juegos, streams, modo ahorro, inicios de sesión y atajos. En Linux la extensión /hunt no está disponible.',
      ],
    },
  },
  {
    version: '0.16.0',
    date: '2026-11-22',
    notes: {
      pt: [
        'Modo economia (botão ECO ou Ctrl+E): esconde todas as contas, que continuam rodando, e mostra uma tela leve com o que precisa de você e os bônus de cada conta. No teste com 4 contas, a CPU do app caiu de ~50% para ~22%.',
        'Medidor de CPU e RAM do app na barra de cima, com jogos e lives incluídos.',
        'Lado direito da barra organizado em seções: extensões, recursos, idiomas e opções; o apoio virou só o ♥.',
        'Contas sem login na Twitch ou na Kick não abrem mais lives (que não rendiam nada): aparece um botão Entrar na barra do slot, no painel, nas Settings e no modo economia, e as lives começam assim que você entra.',
        'Lives em segundo plano pedem memória baixa ao WebView2: cerca de 1 GB a menos com 32 lives.',
      ],
      en: [
        'Economy mode (ECO button or Ctrl+E): hides every account, which keeps running, and shows a light screen with what needs you and each account\'s bonuses. In a test with 4 accounts, the app\'s CPU went from ~50% to ~22%.',
        'CPU and RAM meter for the whole app on the top bar, games and streams included.',
        'Right side of the top bar arranged in sections: extensions, resources, languages and options; support is now just the ♥.',
        'Accounts not logged in on Twitch or Kick no longer open streams (they earned nothing): a Log in button shows on the slot bar, the side panel, Settings and economy mode, and the streams start as soon as you log in.',
        'Background streams ask WebView2 for low memory: about 1 GB less with 32 streams.',
      ],
      es: [
        'Modo ahorro (botón ECO o Ctrl+E): oculta todas las cuentas, que siguen funcionando, y muestra una pantalla ligera con lo que te necesita y los bonos de cada cuenta. En una prueba con 4 cuentas, la CPU de la app bajó de ~50% a ~22%.',
        'Medidor de CPU y RAM de toda la app en la barra superior, con juegos y streams incluidos.',
        'Lado derecho de la barra organizado en secciones: extensiones, recursos, idiomas y opciones; el apoyo ahora es solo el ♥.',
        'Las cuentas sin sesión en Twitch o Kick ya no abren streams (no daban nada): aparece un botón Entrar en la barra del slot, el panel, Ajustes y el modo ahorro, y los streams empiezan en cuanto entras.',
        'Los streams en segundo plano piden memoria baja a WebView2: cerca de 1 GB menos con 32 streams.',
      ],
    },
  },
  {
    version: '0.15.1',
    date: '2026-11-22',
    notes: {
      pt: ['"Entendi" nesta janela e Esc nas Settings agora fecham a janela (antes ela ficava branca e aberta).'],
      en: ['"Got it" in this window and Esc in Settings now close the window (it used to stay open and blank).'],
      es: ['"Entendido" en esta ventana y Esc en Ajustes ahora cierran la ventana (antes se quedaba abierta y en blanco).'],
    },
  },
  {
    version: '0.15.0',
    date: '2026-11-22',
    notes: {
      pt: [
        'Atalhos de teclado configuráveis em ⚙ → Atalhos, com os que já existiam (Ctrl+1…4).',
        'Novos atalhos: Ctrl+G alterna entre a grade e o último slot em tela cheia, Ctrl+Shift+R recarrega todas as páginas do jogo e Ctrl+T abre um novo slot.',
        'Os atalhos funcionam mesmo com o foco dentro de um jogo ou de uma live.',
        'Esta janela de novidades: aparece depois de cada atualização e também em ⚙ → Sobre.',
      ],
      en: [
        'Configurable keyboard shortcuts in ⚙ → Shortcuts, including the existing ones (Ctrl+1…4).',
        'New shortcuts: Ctrl+G switches between the grid and the last fullscreen slot, Ctrl+Shift+R reloads every game page and Ctrl+T opens a new slot.',
        'Shortcuts work even with the focus inside a game or stream.',
        'This "What\'s new" window: it shows after each update, and from ⚙ → About.',
      ],
      es: [
        'Atajos de teclado configurables en ⚙ → Atajos, incluidos los que ya existían (Ctrl+1…4).',
        'Nuevos atajos: Ctrl+G alterna entre la cuadrícula y el último slot en pantalla completa, Ctrl+Shift+R recarga todas las páginas del juego y Ctrl+T abre un nuevo slot.',
        'Los atajos funcionan incluso con el foco dentro de un juego o stream.',
        'Esta ventana de novedades: aparece tras cada actualización y también en ⚙ → Acerca de.',
      ],
    },
  },
  {
    version: '0.14.0',
    date: '2026-11-22',
    notes: {
      pt: [
        'O ♡ de "não segue" some em segundos quando você segue o canal, na Twitch e na Kick.',
        'O painel lateral também mostra o ♡ ao lado da live.',
        'Nas listas de prioridade (⚙ → Canais): ♡ quando alguma conta não segue o canal e ? quando ainda não abriu, com as contas ao passar o mouse.',
      ],
      en: [
        'The "not following" ♡ goes away within seconds when you follow the channel, on Twitch and Kick.',
        'The side panel shows the ♡ next to the stream too.',
        'In the priority lists (⚙ → Channels): ♡ when some account doesn\'t follow the channel and ? when it hasn\'t opened it yet, with the accounts on hover.',
      ],
      es: [
        'El ♡ de "no lo sigue" desaparece en segundos cuando sigues el canal, en Twitch y Kick.',
        'El panel lateral también muestra el ♡ junto al stream.',
        'En las listas de prioridad (⚙ → Canales): ♡ cuando alguna cuenta no sigue el canal y ? cuando aún no lo abrió, con las cuentas al pasar el ratón.',
      ],
    },
  },
  {
    version: '0.13.0',
    date: '2026-11-22',
    notes: {
      pt: [
        'Resgates na Twitch mais confiáveis: passa pela tela de boas-vindas dos pontos e espera o botão de confirmar ser liberado.',
        'Dica ♡ na pílula da live quando a conta não segue o canal (o app nunca segue sozinho).',
        'Bônus no cabeçalho do slot como XP, CAP e LURE.',
      ],
      en: [
        'More reliable Twitch redeems: steps past the points welcome screen and waits for the confirm button to turn on.',
        '♡ tip on a stream\'s pill when the account doesn\'t follow the channel (the app never follows by itself).',
        'Bonuses in the slot header read XP, CAP and LURE.',
      ],
      es: [
        'Canjes en Twitch más fiables: pasa la pantalla de bienvenida de los puntos y espera a que el botón de confirmar se active.',
        'Consejo ♡ en la píldora del stream cuando la cuenta no sigue el canal (la app nunca sigue por sí sola).',
        'Bonos en la cabecera del slot como XP, CAP y LURE.',
      ],
    },
  },
  {
    version: '0.12.1',
    date: '2026-11-21',
    notes: {
      pt: ['As lives continuam tocando com o app minimizado ou na bandeja (a Twitch não trava mais pausada).'],
      en: ['Streams keep playing while the app is minimized or in the tray (Twitch no longer gets stuck paused).'],
      es: ['Los streams siguen reproduciéndose con la app minimizada o en la bandeja (Twitch ya no se queda en pausa).'],
    },
  },
  {
    version: '0.12.0',
    date: '2026-11-21',
    notes: {
      pt: [
        'Metas de resgate: mantém cada bônus acima das horas escolhidas, na ordem da lista.',
        'Settings organizadas em abas.',
        'Troca mais rápida de lives que ficaram offline.',
      ],
      en: [
        'Redeem goals: keeps each bonus above the hours you choose, top of the list first.',
        'Settings organized in tabs.',
        'Faster swap of streams that went offline.',
      ],
      es: [
        'Metas de canje: mantiene cada bono por encima de las horas elegidas, en el orden de la lista.',
        'Ajustes organizados en pestañas.',
        'Cambio más rápido de streams que se quedaron offline.',
      ],
    },
  },
];
