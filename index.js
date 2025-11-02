import { Client, GatewayIntentBits } from 'discord.js';
import { DisTube } from 'distube';
import { YtDlpPlugin } from '@distube/yt-dlp';
import { config } from 'dotenv';

// Carga variables de entorno desde un archivo .env
config();

/*
 * Este bot utiliza la biblioteca DisTube para reproducir audio a partir de
 * enlaces de YouTube o de términos de búsqueda. Según la documentación de
 * DisTube, el método distube.play() se encargará de unir el bot al canal de
 * voz y reproducir la canción desde la URL o del primer resultado de búsqueda【182798498060117†L52-L86】.
 * Para mejorar la fiabilidad de las descargas, se utiliza el plugin
 * @distube/yt‑dlp, que emplea yt‑dlp como extractor【982280824141874†L54-L63】.
 */

// Establece el prefijo del bot. Puedes cambiarlo a tu gusto.
const prefix = '!';

// Inicializa el cliente de Discord con los intents necesarios para escuchar
// mensajes, estados de voz y operaciones en servidores. Discord.js v14 utiliza
// GatewayIntentBits en lugar de Intents.FLAGS.
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Configura una instancia de DisTube. El parámetro searchSongs controla si se
// muestran resultados interactivos (0 desactiva el menú). Los plugins
// permiten usar yt‑dlp como extractor para sortear las limitaciones de
// YouTube【281983887051764†L27-L36】. El parámetro leaveOnEmpty hace que el bot
// abandone el canal cuando todos los usuarios se desconecten.
const distube = new DisTube(client, {
  searchSongs: 0,
  emitNewSongOnly: true,
  leaveOnEmpty: true,
  plugins: [new YtDlpPlugin({ update: true })]
});

// Evento que se ejecuta cuando el bot está listo. Útil para comprobar que el
// bot se ha conectado correctamente a Discord.
client.on('ready', () => {
  console.log(`Bot iniciado como ${client.user.tag}`);
});

// Manejador de mensajes. Comprueba si el mensaje comienza con el prefijo y
// evita responder a otros bots. Obtiene el comando y sus argumentos.
client.on('messageCreate', async (message) => {
  if (!message.content.startsWith(prefix) || message.author.bot) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();

  // Comando !play: reproduce música usando una búsqueda o enlace
  if (command === 'play') {
    // Verifica que el usuario esté en un canal de voz
    if (!message.member?.voice?.channel) {
      return message.reply('Debes unirte a un canal de voz para reproducir música.');
    }
    // Comprueba que haya un término de búsqueda o enlace
    if (args.length === 0) {
      return message.reply('Proporciona el nombre de la canción o el enlace de YouTube.');
    }
    const query = args.join(' ');
    try {
      // Usa distube.play() para reproducir la canción【182798498060117†L52-L86】
      await distube.play(message.member.voice.channel, query, {
        member: message.member,
        textChannel: message.channel,
        message
      });
    } catch (error) {
      console.error('Error al reproducir:', error);
      message.channel.send('Ocurrió un error al intentar reproducir la canción.');
    }
  }
  // Comando !skip: salta la canción actual
  else if (command === 'skip') {
    try {
      await distube.skip(message);
      message.channel.send('Canción saltada.');
    } catch (error) {
      message.channel.send('No se puede saltar la canción.');
    }
  }
  // Comando !stop: detiene la reproducción y limpia la cola
  else if (command === 'stop') {
    distube.stop(message);
    message.channel.send('Se detuvo la reproducción y se limpió la cola.');
  }
  // Comando !queue: muestra la cola de reproducción
  else if (command === 'queue') {
    const queue = distube.getQueue(message.guildId);
    if (!queue) {
      return message.channel.send('La cola está vacía.');
    }
    const list = queue.songs
      .map((song, index) => `${index + 1}. ${song.name}`)
      .join('\n');
    message.channel.send('Cola de reproducción:\n' + list);
  }
});

// Eventos de DisTube para registrar información de la cola y errores
distube.on('playSong', (queue, song) => {
  queue.textChannel?.send(`🎵 Reproduciendo ahora: **${song.name}** (${song.formattedDuration})`);
});

distube.on('addSong', (queue, song) => {
  queue.textChannel?.send(`➕ Añadido a la cola: **${song.name}** (${song.formattedDuration})`);
});

distube.on('error', (channel, error) => {
  console.error(error);
  channel?.send('Se produjo un error en DisTube: ' + error.toString().slice(0, 1970));
});

// Inicia sesión en Discord. Asegúrate de tener un archivo .env con la variable BOT_TOKEN definida.
client.login(process.env.BOT_TOKEN);