const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionsBitField
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");

// =====================================
// CONFIGURAÇÕES PRINCIPAIS
// =====================================

const TOKEN = process.env.DISCORD_TOKEN;
const OWNER_ID = "1533306874513068093";
const PREFIX = "!";

if (!TOKEN) {
  console.error("ERRO: configure DISCORD_TOKEN na hospedagem.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel, Partials.Message]
});

// =====================================
// ARQUIVOS
// =====================================

const FILES = {
  data: "data.json",
  keys: "keys.json",
  guilds: "guilds.json",
  matches: "matches.json",
  rooms: "rooms.json",
  players: "players.json",
  blacklist: "blacklist.json",
  logs: "logs.json"
};

const DEFAULTS = {
  data: {
    version: 1,
    createdAt: null,
    maintenance: false
  },
  keys: { keys: {} },
  guilds: { guilds: {} },
  matches: { matches: {} },
  rooms: { rooms: {} },
  players: { players: {} },
  blacklist: { records: {} },
  logs: { logs: [] }
};

const database = {};

function loadFile(name) {
  const filePath = path.join(__dirname, FILES[name]);

  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(
        filePath,
        JSON.stringify(DEFAULTS[name], null, 2)
      );
    }

    const content = fs.readFileSync(filePath, "utf8");
    return JSON.parse(content);
  } catch (error) {
    console.error(`Erro ao carregar ${FILES[name]}:`, error);
    return structuredClone(DEFAULTS[name]);
  }
}

function saveFile(name) {
  const filePath = path.join(__dirname, FILES[name]);
  const temporaryPath = `${filePath}.tmp`;

  try {
    fs.writeFileSync(
      temporaryPath,
      JSON.stringify(database[name], null, 2)
    );

    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    console.error(`Erro ao salvar ${FILES[name]}:`, error);
  }
}

function loadDatabase() {
  for (const name of Object.keys(FILES)) {
    database[name] = loadFile(name);
  }

  console.log("Arquivos JSON carregados.");
}

// =====================================
// CONFIGURAÇÃO DE CADA SERVIDOR
// =====================================

function getGuildConfig(guildId) {
  if (!database.guilds.guilds[guildId]) {
    database.guilds.guilds[guildId] = {
      security: {
        antiLink: true,
        antiFlood: true,
        antiSpam: true,
        exemptRoles: [],
        exemptChannels: [],
        logChannel: null
      }
    };

    saveFile("guilds");
  }

  const config = database.guilds.guilds[guildId];

  config.security ??= {};
  config.security.antiLink ??= true;
  config.security.antiFlood ??= true;
  config.security.antiSpam ??= true;
  config.security.exemptRoles ??= [];
  config.security.exemptChannels ??= [];
  config.security.logChannel ??= null;

  return config;
}

// =====================================
// REGISTRO DE LOGS
// =====================================

function addLog(type, details) {
  database.logs.logs.push({
    type,
    details,
    date: new Date().toISOString()
  });

  // Evita crescimento ilimitado do arquivo.
  if (database.logs.logs.length > 5000) {
    database.logs.logs.splice(
      0,
      database.logs.logs.length - 5000
    );
  }

  saveFile("logs");
}

async function sendSecurityLog(guild, config, embed) {
  const channelId = config.security.logChannel;

  if (!channelId) return;

  const channel = guild.channels.cache.get(channelId);
  if (!channel || !channel.isTextBased()) return;

  try {
    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error("Não foi possível enviar o log:", error);
  }
}

// =====================================
// PROTEÇÃO ANTI-FLOOD E ANTI-SPAM
// =====================================

const messageHistory = new Map();

function getHistory(userId, guildId) {
  const key = `${guildId}:${userId}`;

  if (!messageHistory.has(key)) {
    messageHistory.set(key, []);
  }

  return messageHistory.get(key);
}

function checkFlood(history, now) {
  const recent = history.filter(
    item => now - item.time < 5000
  );

  return recent.length >= 6;
}

function checkSpam(history, content, now) {
  const normalized = content.trim().toLowerCase();

  if (!normalized) return false;

  const recentDuplicates = history.filter(
    item =>
      item.content === normalized &&
      now - item.time < 20000
  );

  return recentDuplicates.length >= 2;
}

// =====================================
// SISTEMA DE SEGURANÇA
// =====================================

async function handleSecurity(message) {
  if (!message.guild || message.author.bot) return false;

  const config = getGuildConfig(message.guild.id);
  const security = config.security;

  const member = message.member;

  if (!member) return false;

  const exempt =
    member.permissions.has(PermissionsBitField.Flags.Administrator) ||
    member.permissions.has(PermissionsBitField.Flags.ManageMessages) ||
    security.exemptRoles.some(roleId =>
      member.roles.cache.has(roleId)
    ) ||
    security.exemptChannels.includes(message.channel.id);

  if (exempt) return false;

  const now = Date.now();
  const history = getHistory(
    message.author.id,
    message.guild.id
  );

  const content = message.content || "";

  let reason = null;

  // Anti-link
  const linkRegex =
    /(https?:\/\/|www\.|discord\.gg\/|discord\.com\/invite\/)\S+/i;

  if (security.antiLink && linkRegex.test(content)) {
    reason = "Anti-Link";
  }

  // Anti-flood
  if (!reason && security.antiFlood && checkFlood(history, now)) {
    reason = "Anti-Flood";
  }

  // Anti-spam
  if (!reason && security.antiSpam && checkSpam(history, content, now)) {
    reason = "Anti-Spam";
  }

  history.push({
    time: now,
    content: content.trim().toLowerCase()
  });

  // Mantém somente mensagens recentes.
  const filtered = history.filter(
    item => now - item.time < 20000
  );

  history.length = 0;
  history.push(...filtered);

  if (!reason) return false;

  try {
    await message.delete();
  } catch {
    // O bot precisa de permissão para gerenciar mensagens.
  }

  const embed = new EmbedBuilder()
    .setColor(0xC0C0C0)
    .setTitle("Proteção de segurança")
    .setDescription(
      `Uma mensagem foi removida pelo sistema **${reason}**.`
    )
    .addFields(
      {
        name: "Usuário",
        value: `${message.author.tag} (${message.author.id})`
      },
      {
        name: "Canal",
        value: `<#${message.channel.id}>`
      }
    )
    .setTimestamp();

  await sendSecurityLog(message.guild, config, embed);

  addLog("SECURITY", {
    guildId: message.guild.id,
    userId: message.author.id,
    channelId: message.channel.id,
    reason
  });

  return true;
}

// =====================================
// COMANDO !PAINEL GERAL
// =====================================

async function openGlobalPanel(message) {
  if (message.author.id !== OWNER_ID) {
    return message.reply({
      content: "Você não tem autorização para usar este painel."
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0xC0C0C0)
    .setTitle("ZYPhor Diários | Painel Global")
    .setDescription(
      "Central de gerenciamento geral do bot.\n\n" +
      "Os módulos serão habilitados conforme forem desenvolvidos."
    )
    .addFields(
      {
        name: "Servidores",
        value: `${client.guilds.cache.size}`,
        inline: true
      },
      {
        name: "Usuários em cache",
        value: `${client.users.cache.size}`,
        inline: true
      },
      {
        name: "KEYs cadastradas",
        value: `${Object.keys(database.keys.keys).length}`,
        inline: true
      },
      {
        name: "Módulos",
        value:
          "• Dashboard: estrutura inicial\n" +
          "• KEYs: estrutura inicial\n" +
          "• Servidores: estrutura inicial\n" +
          "• Clientes: estrutura inicial\n" +
          "• Controle: estrutura inicial"
      }
    )
    .setFooter({
      text: "ZYPhor Diários • Administração global"
    })
    .setTimestamp();

  return message.reply({ embeds: [embed] });
}

// =====================================
// COMANDOS DE TEXTO
// =====================================

client.on("messageCreate", async message => {
  if (!message.guild || message.author.bot) return;

  try {
    const blocked = await handleSecurity(message);
    if (blocked) return;

    const content = message.content.trim();

    if (content.toLowerCase() === "!painel geral") {
      await openGlobalPanel(message);
    }
  } catch (error) {
    console.error("Erro em messageCreate:", error);
  }
});

// =====================================
// COMANDO /CONFIG
// =====================================

const commands = [
  new SlashCommandBuilder()
    .setName("config")
    .setDescription("Abre a configuração do ZYPhor Diários.")
];

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands.map(command => command.toJSON()) }
    );

    console.log("Comando /config registrado.");
  } catch (error) {
    console.error("Erro ao registrar comandos:", error);
  }
}

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "config") {
    if (!interaction.guild) {
      return interaction.reply({
        content: "Use este comando dentro de um servidor.",
        ephemeral: true
      });
    }

    const config = getGuildConfig(interaction.guild.id);

    const embed = new EmbedBuilder()
      .setColor(0xC0C0C0)
      .setTitle("ZYPhor Diários | Configuração")
      .setDescription(
        "Central de configuração deste servidor.\n\n" +
        "Os módulos serão adicionados progressivamente."
      )
      .addFields(
        {
          name: "Segurança",
          value:
            `Anti-Link: ${config.security.antiLink ? "Ativo" : "Desativado"}\n` +
            `Anti-Flood: ${config.security.antiFlood ? "Ativo" : "Desativado"}\n` +
            `Anti-Spam: ${config.security.antiSpam ? "Ativo" : "Desativado"}`
        },
        {
          name: "Próximos módulos",
          value:
            "Diários • Horários • Cargos • Salas\n" +
            "Partidas • BLACK • Telagem • Tickets"
        }
      )
      .setFooter({
        text: "ZYPhor Diários • Configuração por servidor"
      });

    return interaction.reply({
      embeds: [embed],
      ephemeral: true
    });
  }
});

// =====================================
// EVENTOS DO BOT
// =====================================

client.once("ready", async () => {
  console.log("--------------------------------");
  console.log(`ZYPhor conectado como ${client.user.tag}`);
  console.log(`Servidores: ${client.guilds.cache.size}`);
  console.log("--------------------------------");

  await registerCommands();
});

client.on("guildCreate", guild => {
  getGuildConfig(guild.id);

  addLog("GUILD_JOIN", {
    guildId: guild.id,
    guildName: guild.name
  });
});

client.on("guildDelete", guild => {
  addLog("GUILD_LEAVE", {
    guildId: guild.id,
    guildName: guild.name
  });
});

// =====================================
// INICIALIZAÇÃO
// =====================================

loadDatabase();

client.login(TOKEN).catch(error => {
  console.error("Não foi possível conectar o bot:", error);
  process.exit(1);
});
