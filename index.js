// ======================================================
// ZYPHOR DIÁRIOS — NOVA VERSÃO
// PARTE 1/4 — BASE, ARQUIVOS E FUNÇÕES PRINCIPAIS
// ======================================================

const {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  PermissionsBitField,
  ChannelType,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  MessageFlags
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// ======================================================
// CONFIGURAÇÕES GERAIS
// ======================================================

const OWNER_ID = "1533306874513068093";

const PREFIX = "!";

const DATA_DIR = __dirname;

const TOKEN = process.env.DISCORD_TOKEN;

const CLIENT_ID = process.env.CLIENT_ID;

const TEST_GUILD_ID = process.env.TEST_GUILD_ID || null;

// ======================================================
// EMOJIS PERSONALIZADOS
// ======================================================

const EMOJI = {
  adicionar: "<:adicionar:1578850756088430622>",
  back: "<:back:1578850757866823681>",
  check: "<:check:1578850759678885898>",
  clock: "<:clock:1578850761398423653>",
  comentarios: "<:comentarios:1578850763357036735>",
  config: "<:config:1578850765643055134>",
  controle: "<:controle:1578850767543209995>",
  copy: "<:copy:1578850771292659874>",
  copiar: "<:copiar:1578850769564606677>",
  correio: "<:correio:1578850773016510546>",
  cross: "<:cross:1578850774786768977>",
  download: "<:download:1578850776988516404>",
  eventoarena: "<:eventoarena:1578850797339279480>",
  exclamacao: "<:exclamacao:1578850798958411906>",
  lock: "<:lock:1578850819992723457>",
  lose: "<:lose:1578850833137795103>",
  mode: "<:mode:1578850811537264715>",
  patente: "<:patente_desafiante:1578850822165364826>",
  emu: "<:plataforma_emu:1578850800778879056>",
  misto: "<:plataforma_misto:1578850803983057036>",
  mobile: "<:plataforma_mob:1578850802284363846>",
  plus: "<:plus:1578850829811589310>",
  ponto: "<:ponto_orange:1578850831049031863>",
  proibicao: "<:proibicao:1578850809054105746>",
  role: "<:role:1578850823553810645>",
  sair: "<:sair:1578850825516748921>",
  sala: "<:sala:1578273040595292323>",
  settings: "<:settings:1578850827571831835>",
  trash: "<:trash:1578850805723955292>",
  warn: "<:warn:1578850807078723626>"
};

// ======================================================
// CLIENTE DISCORD
// ======================================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction
  ]
});

// ======================================================
// ARQUIVOS JSON
// ======================================================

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
    version: 2,
    ownerId: OWNER_ID,
    maintenance: false,
    createdAt: null,
    botStatus: "online",
    globalBlacklist: [],
    statistics: {
      keysCreated: 0,
      keysRevoked: 0,
      transfers: 0,
      guildsJoined: 0,
      guildsLeft: 0
    }
  },

  keys: {
    keys: []
  },

  guilds: {
    guilds: {}
  },

  matches: {
    matches: [],
    diaries: [],
    registrations: [],
    brackets: []
  },

  rooms: {
    rooms: [],
    profiles: {
      ap: {},
      solo: {},
      duo: {}
    }
  },

  players: {
    players: [],
    registrations: []
  },

  blacklist: {
    records: []
  },

  logs: {
    entries: []
  }
};

// ======================================================
// BANCO JSON
// ======================================================

const database = {};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readJSON(fileName, fallback) {
  const filePath = path.join(DATA_DIR, fileName);

  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(
        filePath,
        JSON.stringify(fallback, null, 2)
      );

      return clone(fallback);
    }

    const content = fs.readFileSync(filePath, "utf8");

    if (!content.trim()) {
      return clone(fallback);
    }

    const parsed = JSON.parse(content);

    return {
      ...clone(fallback),
      ...parsed
    };

  } catch (error) {
    console.error(
      `[JSON] Erro ao ler ${fileName}:`,
      error.message
    );

    return clone(fallback);
  }
}

const saveQueues = {};

function saveJSON(name) {
  const fileName = FILES[name];

  if (!fileName) {
    throw new Error(`Arquivo desconhecido: ${name}`);
  }

  const filePath = path.join(DATA_DIR, fileName);

  const temporaryPath = `${filePath}.tmp`;

  const previous = saveQueues[name] || Promise.resolve();

  const current = previous
    .catch(() => {})
    .then(async () => {
      const content = JSON.stringify(
        database[name],
        null,
        2
      );

      await fs.promises.writeFile(
        temporaryPath,
        content,
        "utf8"
      );

      await fs.promises.rename(
        temporaryPath,
        filePath
      );
    });

  saveQueues[name] = current;

  return current;
}

function loadDatabase() {
  for (const [name, fileName] of Object.entries(FILES)) {
    database[name] = readJSON(
      fileName,
      DEFAULTS[name]
    );
  }

  if (!database.data.ownerId) {
    database.data.ownerId = OWNER_ID;
  }
}

// ======================================================
// FUNÇÕES UTILITÁRIAS
// ======================================================

function createId() {
  return crypto.randomUUID();
}

function timestamp() {
  return new Date().toISOString();
}

function formatDate(date) {
  if (!date) return "Não definido";

  return new Date(date).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo"
  });
}

function isOwner(userId) {
  return userId === OWNER_ID;
}

function isGuildAdmin(member) {
  if (!member) return false;

  if (member.id === OWNER_ID) {
    return true;
  }

  const config = database.guilds.guilds[
    member.guild.id
  ];

  if (
    member.permissions.has(
      PermissionsBitField.Flags.Administrator
    )
  ) {
    return true;
  }

  if (!config?.adminRoleId) {
    return false;
  }

  return member.roles.cache.has(config.adminRoleId);
}

function getGuildConfig(guildId) {
  if (!database.guilds.guilds[guildId]) {
    database.guilds.guilds[guildId] = {
      enabled: true,

      adminRoleId: null,
      staffRoleId: null,
      ssRoleId: null,

      logsChannelId: null,
      registrationChannelId: null,
      ticketCategoryId: null,
      ticketPanelChannelId: null,
      blackChannelId: null,
      roomChannelId: null,

      security: {
        antiLink: false,
        antiFlood: false,
        antiSpam: false,

        exemptRoles: [],
        exemptChannels: [],

        action: "delete"
      },

      diaries: [],

      schedules: [],

      tickets: {
        enabled: false,
        categories: []
      },

      telagem: {
        enabled: false,
        maximumPerStaff: 2
      },

      appearance: {
        title: "ZYPhor Diários",
        description: "Painel de gerenciamento"
      },

      createdAt: timestamp()
    };

    saveJSON("guilds").catch(console.error);
  }

  return database.guilds.guilds[guildId];
}

async function sendLog(guild, message) {
  try {
    if (!guild) return;

    const config = getGuildConfig(guild.id);

    if (!config.logsChannelId) return;

    const channel = await guild.channels.fetch(
      config.logsChannelId
    ).catch(() => null);

    if (!channel || !channel.isTextBased()) return;

    await channel.send({
      content: message,
      allowedMentions: {
        parse: []
      }
    });

  } catch (error) {
    console.error("[LOG]", error);
  }
}

function safeText(value, max = 1000) {
  return String(value || "")
    .replace(/@everyone/gi, "@ everyone")
    .replace(/@here/gi, "@ here")
    .slice(0, max);
}

function generateKey() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function block() {
    let result = "";

    for (let i = 0; i < 4; i++) {
      result += characters[
        crypto.randomInt(0, characters.length)
      ];
    }

    return result;
  }

  return `ZYPH-${block()}-${block()}-${block()}`;
}

function getKey(code) {
  return database.keys.keys.find(
    key => key.code === code
  );
}

function getActiveKey(guildId) {
  return database.keys.keys.find(
    key =>
      key.guildId === guildId &&
      key.status === "active" &&
      (!key.expiresAt || new Date(key.expiresAt) > new Date())
  );
}

function hasValidLicense(guildId) {
  return Boolean(getActiveKey(guildId));
}

function makeEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0x303030)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

function makeButton(id, label, emoji, style = ButtonStyle.Secondary) {
  const button = new ButtonBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style);

  if (emoji) {
    button.setEmoji(emoji);
  }

  return button;
}

// ======================================================
// CONTROLE DE INSCRIÇÕES E PROTEÇÃO DE DUPLICIDADE
// ======================================================

const pendingActions = new Set();

function lockAction(key) {
  if (pendingActions.has(key)) {
    return false;
  }

  pendingActions.add(key);

  return true;
}

function unlockAction(key) {
  pendingActions.delete(key);
}

function findRegistration(userId, guildId) {
  return database.matches.registrations.find(
    registration =>
      registration.userId === userId &&
      registration.guildId === guildId &&
      ["pending", "approved"].includes(registration.status)
  );
}

function findDiary(diaryId, guildId) {
  return database.matches.diaries.find(
    diary =>
      diary.id === diaryId &&
      diary.guildId === guildId
  );
}

// ======================================================
// VERIFICAÇÃO DE CONFIGURAÇÃO
// ======================================================

function isConfigured(guildId) {
  const config = getGuildConfig(guildId);

  return Boolean(
    config.adminRoleId &&
    config.registrationChannelId
  );
}

function getStaffRole(guild) {
  const config = getGuildConfig(guild.id);

  if (!config.staffRoleId) {
    return null;
  }

  return guild.roles.cache.get(
    config.staffRoleId
  ) || null;
}

// ======================================================
// FIM DA PARTE 1
// A PARTE 2 CONTINUA ABAIXO DESTE CÓDIGO
// ======================================================// ======================================================
// ZYPHOR DIÁRIOS — PARTE 2/4
// KEYs, LICENÇAS E PAINEL DO PROPRIETÁRIO
// ======================================================

// ======================================================
// TRANSFERÊNCIAS PENDENTES
// ======================================================

const pendingTransfers = new Map();

// ======================================================
// SISTEMA DE KEY
// ======================================================

function createLicense({
  buyerId,
  durationDays = 30,
  note = "",
  invite = ""
}) {
  const code = generateKey();

  const license = {
    id: createId(),
    code,
    buyerId,
    guildId: null,
    status: "unused",
    durationDays,
    createdAt: timestamp(),
    activatedAt: null,
    expiresAt: null,
    note: safeText(note, 300),
    invite: safeText(invite, 300),
    transferHistory: [],
    revokedAt: null,
    revokedReason: null
  };

  database.keys.keys.push(license);

  database.data.statistics.keysCreated++;

  saveJSON("keys");
  saveJSON("data");

  return license;
}

function listLicenses() {
  return database.keys.keys;
}

function getLicenseStatus(license) {
  if (!license) return "Inexistente";

  if (license.status === "revoked") {
    return "Revogada";
  }

  if (license.status === "unused") {
    return "Não ativada";
  }

  if (
    license.expiresAt &&
    new Date(license.expiresAt) <= new Date()
  ) {
    return "Expirada";
  }

  if (license.guildId) {
    return "Ativa";
  }

  return "Disponível";
}

function activateLicense(license, guildId) {
  if (!license || !guildId) {
    return {
      success: false,
      message: "KEY ou servidor inválido."
    };
  }

  if (license.status === "revoked") {
    return {
      success: false,
      message: "Esta KEY foi revogada."
    };
  }

  if (license.buyerId === "") {
    return {
      success: false,
      message: "Esta KEY não possui proprietário."
    };
  }

  if (
    license.expiresAt &&
    new Date(license.expiresAt) <= new Date()
  ) {
    return {
      success: false,
      message: "Esta KEY está expirada."
    };
  }

  if (license.guildId && license.guildId !== guildId) {
    return {
      success: false,
      transferRequired: true,
      message: "Esta KEY já está vinculada a outro servidor."
    };
  }

  if (!license.activatedAt) {
    license.activatedAt = timestamp();

    license.expiresAt = new Date(
      Date.now() +
      license.durationDays * 24 * 60 * 60 * 1000
    ).toISOString();
  }

  license.guildId = guildId;
  license.status = "active";

  saveJSON("keys");

  return {
    success: true,
    message: "KEY ativada com sucesso."
  };
}

function renewLicense(license, extraDays) {
  if (!license || license.status === "revoked") {
    return false;
  }

  const days = Number(extraDays);

  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    return false;
  }

  const now = Date.now();

  const currentExpiry = license.expiresAt
    ? new Date(license.expiresAt).getTime()
    : now;

  const start = Math.max(now, currentExpiry);

  license.expiresAt = new Date(
    start + days * 24 * 60 * 60 * 1000
  ).toISOString();

  if (license.activatedAt) {
    license.status = "active";
  }

  saveJSON("keys");

  return true;
}

function revokeLicense(license, reason = "Sem motivo informado") {
  if (!license) return false;

  license.status = "revoked";
  license.revokedAt = timestamp();
  license.revokedReason = safeText(reason, 500);

  database.data.statistics.keysRevoked++;

  saveJSON("keys");
  saveJSON("data");

  return true;
}

function getBuyerLicenses(buyerId) {
  return database.keys.keys.filter(
    license => license.buyerId === buyerId
  );
}

// ======================================================
// PAINEL GERAL DO PROPRIETÁRIO
// ======================================================

const OWNER_PANEL_PAGES = [
  {
    name: "Visão geral",
    description: "Resumo geral do funcionamento do ZYPhor."
  },
  {
    name: "Gerenciamento de KEYs",
    description: "Criar, consultar, renovar e revogar licenças."
  },
  {
    name: "Servidores",
    description: "Consultar os servidores conectados ao bot."
  },
  {
    name: "Compradores",
    description: "Consultar as licenças associadas a um usuário."
  },
  {
    name: "Controle do bot",
    description: "Manutenção e informações gerais."
  }
];

function getOwnerStatistics() {
  const guildCount = client.guilds.cache.size;

  const activeKeys = database.keys.keys.filter(
    key => getLicenseStatus(key) === "Ativa"
  ).length;

  const expiredKeys = database.keys.keys.filter(
    key => getLicenseStatus(key) === "Expirada"
  ).length;

  const unusedKeys = database.keys.keys.filter(
    key => getLicenseStatus(key) === "Não ativada"
  ).length;

  const activeGuilds = database.keys.keys
    .filter(key => getLicenseStatus(key) === "Ativa")
    .map(key => key.guildId);

  return {
    guildCount,
    activeKeys,
    expiredKeys,
    unusedKeys,
    totalKeys: database.keys.keys.length,
    uniqueLicensedGuilds: new Set(activeGuilds).size,
    registrations: database.matches.registrations.length,
    matches: database.matches.matches.length
  };
}

function ownerPanel(page = 0) {
  const selectedPage = Math.max(
    0,
    Math.min(page, OWNER_PANEL_PAGES.length - 1)
  );

  const stats = getOwnerStatistics();

  const info = OWNER_PANEL_PAGES[selectedPage];

  const embed = makeEmbed(
    `ZYPhor Diários • ${info.name}`,
    info.description
  );

  if (selectedPage === 0) {
    embed.addFields(
      {
        name: "Servidores",
        value: String(stats.guildCount),
        inline: true
      },
      {
        name: "KEYs totais",
        value: String(stats.totalKeys),
        inline: true
      },
      {
        name: "KEYs ativas",
        value: String(stats.activeKeys),
        inline: true
      },
      {
        name: "KEYs não ativadas",
        value: String(stats.unusedKeys),
        inline: true
      },
      {
        name: "KEYs expiradas",
        value: String(stats.expiredKeys),
        inline: true
      },
      {
        name: "Partidas registradas",
        value: String(stats.matches),
        inline: true
      },
      {
        name: "Inscrições registradas",
        value: String(stats.registrations),
        inline: true
      }
    );
  }

  if (selectedPage === 1) {
    embed.addFields({
      name: "Ações disponíveis",
      value: [
        "`!criarkey ID [dias]` — Criar KEY",
        "`!listarkeys` — Listar KEYs",
        "`!consultarkey KEY` — Consultar KEY",
        "`!renovarkey KEY DIAS` — Renovar KEY",
        "`!revogarkey KEY motivo` — Revogar KEY"
      ].join("\n")
    });
  }

  if (selectedPage === 2) {
    const guilds = client.guilds.cache
      .map(guild => `• ${safeText(guild.name, 60)} — \`${guild.id}\``)
      .slice(0, 15);

    embed.addFields({
      name: "Servidores conectados",
      value: guilds.join("\n") || "Nenhum servidor encontrado."
    });
  }

  if (selectedPage === 3) {
    embed.addFields({
      name: "Consulta de compradores",
      value: "Use `!consultarcomprador ID` para consultar as KEYs de um usuário."
    });
  }

  if (selectedPage === 4) {
    embed.addFields(
      {
        name: "Estado do bot",
        value: database.data.maintenance
          ? "Manutenção ativada"
          : "Funcionamento normal",
        inline: true
      },
      {
        name: "Versão dos dados",
        value: String(database.data.version),
        inline: true
      }
    );
  }

  embed.setFooter({
    text: `Página ${selectedPage + 1}/${OWNER_PANEL_PAGES.length}`
  });

  const buttons = new ActionRowBuilder().addComponents(
    makeButton(
      "ownerpanel_back",
      "Voltar",
      EMOJI.back
    ).setDisabled(selectedPage === 0),

    makeButton(
      "ownerpanel_next",
      "Próximo",
      EMOJI.plus
    ).setDisabled(selectedPage === OWNER_PANEL_PAGES.length - 1),

    makeButton(
      "ownerpanel_refresh",
      "Atualizar",
      EMOJI.settings
    ),

    makeButton(
      "ownerpanel_close",
      "Fechar",
      EMOJI.sair
    )
  );

  return {
    embeds: [embed],
    components: [buttons],
    allowedMentions: {
      parse: []
    }
  };
}

// ======================================================
// COMANDOS DE KEY
// ======================================================

async function processKeyCommand(message, args) {
  if (!isOwner(message.author.id)) {
    return false;
  }

  const command = (args[0] || "").toLowerCase();

  // CRIAR KEY
  if (command === "criarkey") {
    const buyerId = args[1]?.replace(/[<@!>]/g, "");
    const days = Number(args[2] || 30);

    if (!buyerId || !/^\d{17,20}$/.test(buyerId)) {
      await message.reply(
        "Informe um ID válido do Discord.\nExemplo: `!criarkey 123456789012345678 30`"
      );

      return true;
    }

    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      await message.reply("A duração deve ser entre 1 e 3650 dias.");

      return true;
    }

    const license = createLicense({
      buyerId,
      durationDays: days
    });

    await message.reply({
      embeds: [
        makeEmbed(
          "KEY criada",
          [
            `**Código:** \`${license.code}\``,
            `**Comprador:** <@${buyerId}>`,
            `**Duração:** ${days} dias`,
            "**Estado:** Não ativada"
          ].join("\n")
        )
      ],
      allowedMentions: {
        users: [buyerId]
      }
    });

    return true;
  }

  // LISTAR KEYs
  if (command === "listarkeys") {
    const licenses = listLicenses().slice(-15).reverse();

    const description = licenses.length
      ? licenses.map(license =>
          [
            `**${license.code}**`,
            `Comprador: \`${license.buyerId}\``,
            `Estado: ${getLicenseStatus(license)}`,
            `Servidor: ${license.guildId || "Nenhum"}`
          ].join("\n")
        ).join("\n\n")
      : "Nenhuma KEY cadastrada.";

    await message.reply({
      embeds: [
        makeEmbed("KEYs cadastradas", description)
      ]
    });

    return true;
  }

  // CONSULTAR KEY
  if (command === "consultarkey") {
    const code = args[1]?.toUpperCase();
    const license = getKey(code);

    if (!license) {
      await message.reply("KEY não encontrada.");
      return true;
    }

    await message.reply({
      embeds: [
        makeEmbed(
          "Consulta de KEY",
          [
            `**Código:** \`${license.code}\``,
            `**Comprador:** <@${license.buyerId}>`,
            `**Servidor:** ${license.guildId || "Não vinculado"}`,
            `**Estado:** ${getLicenseStatus(license)}`,
            `**Criada:** ${formatDate(license.createdAt)}`,
            `**Ativada:** ${formatDate(license.activatedAt)}`,
            `**Expira:** ${formatDate(license.expiresAt)}`,
            `**Duração:** ${license.durationDays} dias`
          ].join("\n")
        )
      ],
      allowedMentions: {
        parse: []
      }
    });

    return true;
  }

  // RENOVAR KEY
  if (command === "renovarkey") {
    const code = args[1]?.toUpperCase();
    const days = Number(args[2]);
    const license = getKey(code);

    if (!license) {
      await message.reply("KEY não encontrada.");
      return true;
    }

    if (!renewLicense(license, days)) {
      await message.reply("Não foi possível renovar. Confira a duração informada.");
      return true;
    }

    await message.reply(
      `${EMOJI.check} KEY renovada por ${days} dias.\nNova expiração: ${formatDate(license.expiresAt)}`
    );

    return true;
  }

  // REVOGAR KEY
  if (command === "revogarkey") {
    const code = args[1]?.toUpperCase();
    const reason = args.slice(2).join(" ") || "Sem motivo informado";
    const license = getKey(code);

    if (!license) {
      await message.reply("KEY não encontrada.");
      return true;
    }

    revokeLicense(license, reason);

    await message.reply(
      `${EMOJI.check} KEY \`${license.code}\` revogada.\nMotivo: ${safeText(reason, 300)}`
    );

    return true;
  }

  // CONSULTAR COMPRADOR
  if (command === "consultarcomprador") {
    const buyerId = args[1]?.replace(/[<@!>]/g, "");

    if (!buyerId) {
      await message.reply("Informe o ID do comprador.");
      return true;
    }

    const licenses = getBuyerLicenses(buyerId);

    const description = licenses.length
      ? licenses.map(license =>
          `• \`${license.code}\` — ${getLicenseStatus(license)}`
        ).join("\n")
      : "Esse usuário não possui KEYs.";

    await message.reply({
      embeds: [
        makeEmbed(
          `Licenças de ${buyerId}`,
          description
        )
      ]
    });

    return true;
  }

  return false;
}

// ======================================================
// ATIVAÇÃO DE KEY PELO SERVIDOR
// ======================================================

async function processUseKey(message, args) {
  if (!message.guild) return false;

  if ((args[0] || "").toLowerCase() !== "usar") {
    return false;
  }

  if ((args[1] || "").toLowerCase() !== "key") {
    return false;
  }

  const code = args[2]?.toUpperCase();

  if (!code) {
    await message.reply(
      "Use: `!usar key ZYPH-XXXX-XXXX-XXXX`"
    );

    return true;
  }

  const license = getKey(code);

  if (!license) {
    await message.reply("Essa KEY não existe.");
    return true;
  }

  if (license.buyerId !== message.author.id) {
    await message.reply(
      "Essa KEY está vinculada a outro comprador."
    );

    return true;
  }

  if (license.status === "revoked") {
    await message.reply("Essa KEY foi revogada.");
    return true;
  }

  if (
    license.expiresAt &&
    new Date(license.expiresAt) <= new Date()
  ) {
    await message.reply("Essa KEY está expirada.");
    return true;
  }

  if (
    license.guildId &&
    license.guildId !== message.guild.id
  ) {
    const transferId = createId();

    pendingTransfers.set(transferId, {
      licenseId: license.id,
      buyerId: message.author.id,
      oldGuildId: license.guildId,
      newGuildId: message.guild.id,
      createdAt: Date.now()
    });

    const row = new ActionRowBuilder().addComponents(
      makeButton(
        `keytransfer_confirm:${transferId}`,
        "Confirmar transferência",
        EMOJI.check,
        ButtonStyle.Secondary
      ),

      makeButton(
        `keytransfer_cancel:${transferId}`,
        "Cancelar",
        EMOJI.cross,
        ButtonStyle.Secondary
      )
    );

    await message.reply({
      embeds: [
        makeEmbed(
          "Transferência de KEY",
          [
            "Esta KEY já está vinculada a outro servidor.",
            "",
            `**Servidor atual:** \`${license.guildId}\``,
            `**Novo servidor:** \`${message.guild.id}\``,
            "",
            "A transferência mantém a data de expiração original."
          ].join("\n")
        )
      ],
      components: [row]
    });

    return true;
  }

  const result = activateLicense(
    license,
    message.guild.id
  );

  await message.reply(
    result.success
      ? `${EMOJI.check} ${result.message}\nExpiração: ${formatDate(license.expiresAt)}`
      : result.message
  );

  return true;
}

// ======================================================
// REGISTRO DA ÚNICA SLASH COMMAND: /CONFIG
// ======================================================

const CONFIG_COMMAND = {
  name: "config",
  description: "Abrir o painel de configuração do servidor"
};

async function registerConfigCommand() {
  try {
    if (!client.application) return;

    if (TEST_GUILD_ID) {
      const guild = await client.guilds.fetch(TEST_GUILD_ID);

      await guild.commands.set([
        CONFIG_COMMAND
      ]);

      console.log("[SLASH] /config registrado no servidor de teste.");

    } else {
      await client.application.commands.set([
        CONFIG_COMMAND
      ]);

      console.log("[SLASH] /config registrado globalmente.");
    }

  } catch (error) {
    console.error("[SLASH] Erro ao registrar /config:", error);
  }
}

// ======================================================
// FIM DA PARTE 2
// A PARTE 3 CONTINUA ABAIXO DESTE CÓDIGO
// ======================================================// ======================================================
// ZYPHOR DIÁRIOS — PARTE 3/4
// CONFIGURAÇÃO, DIÁRIOS, SALAS E SEGURANÇA
// ======================================================

// ======================================================
// PAINEL DE CONFIGURAÇÃO DO SERVIDOR
// ======================================================

function configMainPanel(guildId) {
  const config = getGuildConfig(guildId);

  const embed = makeEmbed(
    "ZYPhor • Configuração",
    [
      "Painel principal de gerenciamento do servidor.",
      "",
      `**Administrador:** ${config.adminRoleId ? `<@&${config.adminRoleId}>` : "Não configurado"}`,
      `**Equipe:** ${config.staffRoleId ? `<@&${config.staffRoleId}>` : "Não configurada"}`,
      `**Canal de inscrições:** ${config.registrationChannelId ? `<#${config.registrationChannelId}>` : "Não configurado"}`,
      `**Canal de logs:** ${config.logsChannelId ? `<#${config.logsChannelId}>` : "Não configurado"}`,
      "",
      `**Diários cadastrados:** ${database.matches.diaries.filter(d => d.guildId === guildId).length}`,
      `**Segurança:** ${config.security.antiLink || config.security.antiFlood || config.security.antiSpam ? "Ativa" : "Desativada"}`
    ].join("\n")
  );

  const select = new StringSelectMenuBuilder()
    .setCustomId("config_section")
    .setPlaceholder("Selecione uma categoria")
    .addOptions(
      {
        label: "Cargos e permissões",
        value: "roles",
        description: "Configurar ADM e equipe"
      },
      {
        label: "Canais",
        value: "channels",
        description: "Configurar inscrições e registros"
      },
      {
        label: "Diários",
        value: "diaries",
        description: "Criar e gerenciar modalidades"
      },
      {
        label: "Salas",
        value: "rooms",
        description: "Consultar e cadastrar salas"
      },
      {
        label: "Segurança",
        value: "security",
        description: "Anti-link, anti-flood e anti-spam"
      },
      {
        label: "Aparência",
        value: "appearance",
        description: "Editar título e descrição"
      }
    );

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(select)
    ],
    allowedMentions: {
      parse: []
    }
  };
}

// ======================================================
// PAINÉIS DAS CATEGORIAS DE CONFIGURAÇÃO
// ======================================================

function configSectionPanel(guildId, section) {
  const config = getGuildConfig(guildId);

  if (section === "roles") {
    const embed = makeEmbed(
      "Configuração • Cargos",
      [
        `**ADM:** ${config.adminRoleId ? `<@&${config.adminRoleId}>` : "Não definido"}`,
        `**Equipe:** ${config.staffRoleId ? `<@&${config.staffRoleId}>` : "Não definido"}`,
        `**SS:** ${config.ssRoleId ? `<@&${config.ssRoleId}>` : "Não definido"}`,
        "",
        "Use os seletores abaixo para definir os cargos."
      ].join("\n")
    );

    const adminSelect = new RoleSelectMenuBuilder()
      .setCustomId("config_role_admin")
      .setPlaceholder("Selecionar cargo de ADM")
      .setMinValues(1)
      .setMaxValues(1);

    const staffSelect = new RoleSelectMenuBuilder()
      .setCustomId("config_role_staff")
      .setPlaceholder("Selecionar cargo da equipe")
      .setMinValues(1)
      .setMaxValues(1);

    const ssSelect = new RoleSelectMenuBuilder()
      .setCustomId("config_role_ss")
      .setPlaceholder("Selecionar cargo de SS")
      .setMinValues(1)
      .setMaxValues(1);

    return {
      embeds: [embed],
      components: [
        new ActionRowBuilder().addComponents(adminSelect),
        new ActionRowBuilder().addComponents(staffSelect),
        new ActionRowBuilder().addComponents(ssSelect),
        new ActionRowBuilder().addComponents(
          makeButton("config_back", "Voltar", EMOJI.back)
        )
      ]
    };
  }

  if (section === "channels") {
    const embed = makeEmbed(
      "Configuração • Canais",
      [
        `**Inscrições:** ${config.registrationChannelId ? `<#${config.registrationChannelId}>` : "Não definido"}`,
        `**Logs:** ${config.logsChannelId ? `<#${config.logsChannelId}>` : "Não definido"}`,
        `**Salas:** ${config.roomChannelId ? `<#${config.roomChannelId}>` : "Não definido"}`,
        `**BLACK:** ${config.blackChannelId ? `<#${config.blackChannelId}>` : "Não definido"}`,
        "",
        "Selecione os canais que serão utilizados pelo bot."
      ].join("\n")
    );

    const registration = new ChannelSelectMenuBuilder()
      .setCustomId("config_channel_registration")
      .setPlaceholder("Canal de inscrições")
      .setChannelTypes(ChannelType.GuildText);

    const logs = new ChannelSelectMenuBuilder()
      .setCustomId("config_channel_logs")
      .setPlaceholder("Canal de logs")
      .setChannelTypes(ChannelType.GuildText);

    const rooms = new ChannelSelectMenuBuilder()
      .setCustomId("config_channel_rooms")
      .setPlaceholder("Canal de salas")
      .setChannelTypes(ChannelType.GuildText);

    const black = new ChannelSelectMenuBuilder()
      .setCustomId("config_channel_black")
      .setPlaceholder("Canal BLACK")
      .setChannelTypes(ChannelType.GuildText);

    return {
      embeds: [embed],
      components: [
        new ActionRowBuilder().addComponents(registration),
        new ActionRowBuilder().addComponents(logs),
        new ActionRowBuilder().addComponents(rooms),
        new ActionRowBuilder().addComponents(black),
        new ActionRowBuilder().addComponents(
          makeButton("config_back", "Voltar", EMOJI.back)
        )
      ]
    };
  }

  if (section === "diaries") {
    const diaries = database.matches.diaries.filter(
      diary => diary.guildId === guildId
    );

    const description = diaries.length
      ? diaries.map(diary =>
          `• **${safeText(diary.name, 60)}** — ${diary.enabled ? "Aberto" : "Pausado"}\nID: \`${diary.id}\``
        ).join("\n\n")
      : "Nenhum diário cadastrado ainda.";

    const embed = makeEmbed(
      "Configuração • Diários",
      `${description}\n\nCrie modalidades gratuitas e configure os horários de inscrição.`
    );

    const buttons = new ActionRowBuilder().addComponents(
      makeButton("diary_create", "Criar diário", EMOJI.adicionar),
      makeButton("diary_publish", "Publicar painel", EMOJI.check),
      makeButton("config_back", "Voltar", EMOJI.back)
    );

    const select = new StringSelectMenuBuilder()
      .setCustomId("diary_manage_select")
      .setPlaceholder("Gerenciar um diário")
      .addOptions(
        diaries.slice(0, 25).map(diary => ({
          label: safeText(diary.name, 90),
          value: diary.id,
          description: diary.enabled ? "Aberto" : "Pausado"
        }))
      );

    const components = [buttons];

    if (diaries.length) {
      components.push(
        new ActionRowBuilder().addComponents(select)
      );
    }

    return {
      embeds: [embed],
      components
    };
  }

  if (section === "rooms") {
    const recentRooms = database.rooms.rooms
      .filter(room => room.guildId === guildId)
      .slice(-10)
      .reverse();

    const description = recentRooms.length
      ? recentRooms.map(room =>
          `• **${safeText(room.profile, 30)}** — ${formatDate(room.createdAt)}\nEstado: ${room.status}`
        ).join("\n\n")
      : "Nenhuma sala cadastrada.";

    return {
      embeds: [
        makeEmbed(
          "Configuração • Salas",
          [
            "As salas são criadas manualmente no jogo por um ADM.",
            "O bot registra os dados fornecidos pela equipe.",
            "",
            description
          ].join("\n")
        )
      ],
      components: [
        new ActionRowBuilder().addComponents(
          makeButton("room_create_ap", "Sala AP", EMOJI.sala),
          makeButton("room_create_solo", "Mapa Solo", EMOJI.mode),
          makeButton("room_create_duo", "Mapa Duo", EMOJI.mode)
        ),
        new ActionRowBuilder().addComponents(
          makeButton("config_back", "Voltar", EMOJI.back)
        )
      ]
    };
  }

  if (section === "security") {
    const security = config.security;

    const status = value => value ? "Ativado" : "Desativado";

    return {
      embeds: [
        makeEmbed(
          "Configuração • Segurança",
          [
            `**Anti-link:** ${status(security.antiLink)}`,
            `**Anti-flood:** ${status(security.antiFlood)}`,
            `**Anti-spam:** ${status(security.antiSpam)}`,
            `**Ação:** ${security.action}`,
            "",
            "Ative ou desative cada proteção pelos botões."
          ].join("\n")
        )
      ],
      components: [
        new ActionRowBuilder().addComponents(
          makeButton(
            "security_toggle_link",
            "Alternar anti-link",
            EMOJI.lock
          ),
          makeButton(
            "security_toggle_flood",
            "Alternar anti-flood",
            EMOJI.warn
          )
        ),
        new ActionRowBuilder().addComponents(
          makeButton(
            "security_toggle_spam",
            "Alternar anti-spam",
            EMOJI.exclamacao
          ),
          makeButton(
            "security_action",
            "Alterar ação",
            EMOJI.settings
          )
        ),
        new ActionRowBuilder().addComponents(
          makeButton("config_back", "Voltar", EMOJI.back)
        )
      ]
    };
  }

  if (section === "appearance") {
    return {
      embeds: [
        makeEmbed(
          "Configuração • Aparência",
          [
            `**Título:** ${safeText(config.appearance.title, 100)}`,
            `**Descrição:** ${safeText(config.appearance.description, 500)}`,
            "",
            "Use o botão para editar a aparência."
          ].join("\n")
        )
      ],
      components: [
        new ActionRowBuilder().addComponents(
          makeButton(
            "appearance_edit",
            "Editar aparência",
            EMOJI.settings
          ),
          makeButton(
            "config_back",
            "Voltar",
            EMOJI.back
          )
        )
      ]
    };
  }

  return configMainPanel(guildId);
}

// ======================================================
// CRIAÇÃO E GERENCIAMENTO DE DIÁRIOS
// ======================================================

function createDiary({
  guildId,
  name,
  description = "",
  mode = "4x4",
  schedule = "A definir",
  capacity = 10
}) {
  const diary = {
    id: createId(),
    guildId,
    name: safeText(name, 80),
    description: safeText(description, 800),
    mode,
    schedule: safeText(schedule, 100),
    capacity: Math.max(1, Math.min(Number(capacity) || 10, 100)),
    enabled: true,
    createdAt: timestamp(),
    createdBy: null
  };

  database.matches.diaries.push(diary);

  saveJSON("matches");

  return diary;
}

function updateDiary(diaryId, guildId, changes) {
  const diary = findDiary(diaryId, guildId);

  if (!diary) return false;

  if (changes.name !== undefined) {
    diary.name = safeText(changes.name, 80);
  }

  if (changes.description !== undefined) {
    diary.description = safeText(changes.description, 800);
  }

  if (changes.schedule !== undefined) {
    diary.schedule = safeText(changes.schedule, 100);
  }

  if (changes.capacity !== undefined) {
    const capacity = Number(changes.capacity);

    if (
      Number.isInteger(capacity) &&
      capacity >= 1 &&
      capacity <= 100
    ) {
      diary.capacity = capacity;
    }
  }

  if (changes.enabled !== undefined) {
    diary.enabled = Boolean(changes.enabled);
  }

  saveJSON("matches");

  return true;
}

function getDiaryRegistrations(diaryId) {
  return database.matches.registrations.filter(
    registration =>
      registration.diaryId === diaryId &&
      ["pending", "approved"].includes(registration.status)
  );
}

function diaryPublicPanel(diary) {
  const registrations = getDiaryRegistrations(diary.id);

  const available = Math.max(
    0,
    diary.capacity - registrations.length
  );

  const embed = makeEmbed(
    `${EMOJI.eventoarena} ${diary.name}`,
    [
      safeText(diary.description, 800),
      "",
      `**Modalidade:** ${diary.mode}`,
      `**Horário:** ${diary.schedule}`,
      `**Vagas disponíveis:** ${available}/${diary.capacity}`,
      "",
      "As inscrições são gratuitas e dependem da aprovação da equipe."
    ].join("\n")
  );

  const row = new ActionRowBuilder().addComponents(
    makeButton(
      `diary_register:${diary.id}`,
      "Solicitar inscrição",
      EMOJI.adicionar
    )
  );

  return {
    embeds: [embed],
    components: [row],
    allowedMentions: {
      parse: []
    }
  };
}

// ======================================================
// SOLICITAÇÃO DE INSCRIÇÃO
// ======================================================

async function createRegistration(interaction, diaryId, ffId) {
  const guildId = interaction.guildId;
  const userId = interaction.user.id;

  const diary = findDiary(diaryId, guildId);

  if (!diary || !diary.enabled) {
    return {
      success: false,
      message: "Esse diário não está disponível."
    };
  }

  const lockKey = `registration:${guildId}:${userId}`;

  if (!lockAction(lockKey)) {
    return {
      success: false,
      message: "Sua solicitação já está sendo processada."
    };
  }

  try {
    if (findRegistration(userId, guildId)) {
      return {
        success: false,
        message: "Você já possui uma inscrição ativa neste servidor."
      };
    }

    const cleanFFId = String(ffId || "").trim();

    if (!/^\d{5,15}$/.test(cleanFFId)) {
      return {
        success: false,
        message: "Informe um ID de jogador válido."
      };
    }

    const duplicateFF = database.matches.registrations.some(
      registration =>
        registration.guildId === guildId &&
        registration.ffId === cleanFFId &&
        ["pending", "approved"].includes(registration.status)
    );

    if (duplicateFF) {
      return {
        success: false,
        message: "Esse ID de jogador já possui uma inscrição ativa."
      };
    }

    if (getDiaryRegistrations(diaryId).length >= diary.capacity) {
      return {
        success: false,
        message: "Não há vagas disponíveis nesse diário."
      };
    }

    const registration = {
      id: createId(),
      guildId,
      diaryId,
      userId,
      ffId: cleanFFId,
      status: "pending",
      createdAt: timestamp(),
      reviewedAt: null,
      reviewedBy: null,
      threadId: null
    };

    database.matches.registrations.push(registration);

    saveJSON("matches");

    return {
      success: true,
      registration
    };

  } finally {
    unlockAction(lockKey);
  }
}

// ======================================================
// CRIAR TÓPICO PRIVADO DA INSCRIÇÃO
// ======================================================

async function createRegistrationThread(guild, registration) {
  const config = getGuildConfig(guild.id);

  if (!config.registrationChannelId) {
    throw new Error("Canal de inscrições não configurado.");
  }

  const parent = await guild.channels.fetch(
    config.registrationChannelId
  );

  if (
    !parent ||
    !parent.isTextBased() ||
    !parent.threads
  ) {
    throw new Error("O canal configurado não aceita tópicos.");
  }

  const diary = findDiary(
    registration.diaryId,
    guild.id
  );

  const thread = await parent.threads.create({
    name: `inscricao-${registration.userId}`,
    autoArchiveDuration: 1440,
    type: ChannelType.PrivateThread,
    reason: "Solicitação de inscrição no diário"
  });

  await thread.members.add(registration.userId);

  const staffRole = getStaffRole(guild);

  if (staffRole) {
    const members = await guild.members.fetch();

    const staffMembers = members.filter(
      member => member.roles.cache.has(staffRole.id)
    );

    for (const member of staffMembers.values()) {
      await thread.members.add(member.id).catch(() => {});
    }
  }

  const embed = makeEmbed(
    "Nova solicitação de inscrição",
    [
      `**Jogador:** <@${registration.userId}>`,
      `**ID Free Fire:** \`${registration.ffId}\``,
      `**Diário:** ${diary ? diary.name : "Desconhecido"}`,
      `**Modalidade:** ${diary ? diary.mode : "Não definida"}`,
      `**Estado:** Aguardando análise`,
      "",
      "A equipe pode aprovar ou rejeitar a solicitação."
    ].join("\n")
  );

  const row = new ActionRowBuilder().addComponents(
    makeButton(
      `registration_approve:${registration.id}`,
      "Aprovar",
      EMOJI.role
    ),
    makeButton(
      `registration_reject:${registration.id}`,
      "Rejeitar",
      EMOJI.cross
    )
  );

  await thread.send({
    embeds: [embed],
    components: [row],
    allowedMentions: {
      users: [registration.userId]
    }
  });

  registration.threadId = thread.id;

  await saveJSON("matches");

  return thread;
}

// ======================================================
// REVISÃO DE INSCRIÇÕES
// ======================================================

function reviewRegistration(registrationId, guildId, staffId, approved) {
  const registration = database.matches.registrations.find(
    item =>
      item.id === registrationId &&
      item.guildId === guildId
  );

  if (!registration || registration.status !== "pending") {
    return false;
  }

  registration.status = approved ? "approved" : "rejected";
  registration.reviewedAt = timestamp();
  registration.reviewedBy = staffId;

  saveJSON("matches");

  return registration;
}

// ======================================================
// SISTEMA DE SALAS MANUAIS
// ======================================================

const ROOM_PROFILES = {
  ap: {
    name: "AP",
    mode: "4x4 fechado",
    map: "Bermuda normal",
    weapons: [
      "Águia do Deserto (AG)",
      "XM8",
      "UMP"
    ],
    equipment: [
      "Colete nível 3",
      "Capacete nível 2",
      "Kit de reparo",
      "Cogumelo",
      "Máximo de 3 paredes de gelo"
    ],
    money: 999,
    spectators: true
  },

  solo: {
    name: "Mapa Aberto Solo",
    mode: "Solo",
    map: "Mapa aberto",
    weapons: ["Todas"],
    equipment: ["Configuração aberta"],
    money: 999,
    spectators: false
  },

  duo: {
    name: "Mapa Aberto Duo",
    mode: "Duo",
    map: "Mapa aberto",
    weapons: ["Todas"],
    equipment: ["Configuração aberta"],
    money: 999,
    spectators: false
  }
};

function createRoom(guildId, profileKey, createdBy) {
  const profile = ROOM_PROFILES[profileKey];

  if (!profile) return null;

  const room = {
    id: createId(),
    guildId,
    profile: profileKey,
    profileName: profile.name,
    mode: profile.mode,
    map: profile.map,
    weapons: profile.weapons,
    equipment: profile.equipment,
    money: profile.money,
    spectators: profile.spectators,
    roomId: null,
    password: null,
    createdBy,
    createdAt: timestamp(),
    status: "waiting_for_adm"
  };

  database.rooms.rooms.push(room);

  saveJSON("rooms");

  return room;
}

function getRoom(roomId, guildId) {
  return database.rooms.rooms.find(
    room =>
      room.id === roomId &&
      room.guildId === guildId
  );
}

function setRoomCredentials(room, roomCode, password) {
  if (!room) return false;

  const cleanCode = String(roomCode || "").trim();
  const cleanPassword = String(password || "").trim();

  if (
    cleanCode.length < 3 ||
    cleanCode.length > 30 ||
    cleanPassword.length < 1 ||
    cleanPassword.length > 30
  ) {
    return false;
  }

  room.roomId = cleanCode;
  room.password = cleanPassword;
  room.status = "ready";
  room.updatedAt = timestamp();

  saveJSON("rooms");

  return true;
}

function roomStaffPanel(room) {
  const profile = ROOM_PROFILES[room.profile];

  return {
    embeds: [
      makeEmbed(
        `Sala • ${room.profileName}`,
        [
          `**Modalidade:** ${room.mode}`,
          `**Mapa:** ${room.map}`,
          `**Armas:** ${room.weapons.join(", ")}`,
          `**Equipamentos:** ${room.equipment.join(", ")}`,
          `**Dinheiro:** ${room.money}`,
          `**Espectadores:** ${room.spectators ? "Permitidos" : "Não permitidos"}`,
          "",
          `**Estado:** ${room.status === "ready" ? "Pronta" : "Aguardando ADM"}`,
          `**Criada por:** <@${room.createdBy}>`,
          "",
          "Um ADM deve criar a sala dentro do jogo e cadastrar os dados pelo botão."
        ].join("\n")
      )
    ],
    components: [
      new ActionRowBuilder().addComponents(
        makeButton(
          `room_credentials:${room.id}`,
          "Cadastrar ID e senha",
          EMOJI.lock
        ),
        makeButton(
          `room_cancel:${room.id}`,
          "Cancelar sala",
          EMOJI.cross
        )
      )
    ],
    allowedMentions: {
      parse: []
    }
  };
}

// ======================================================
// PUBLICAÇÃO PRIVADA DOS DADOS DA SALA
// ======================================================

async function publishRoomCredentials(guild, room) {
  const config = getGuildConfig(guild.id);

  const targetId = room.threadId || config.roomChannelId;

  if (!targetId) {
    throw new Error("Nenhum canal ou tópico para publicar a sala.");
  }

  const target = await guild.channels.fetch(targetId).catch(() => null);

  if (!target || !target.isTextBased()) {
    throw new Error("Canal de publicação inválido.");
  }

  const embed = makeEmbed(
    `Dados da sala • ${room.profileName}`,
    [
      `**ID da sala:** \`${room.roomId}\``,
      `**Senha:** ||${room.password}||`,
      `**Modalidade:** ${room.mode}`,
      `**Mapa:** ${room.map}`,
      "",
      "Não compartilhe os dados fora do grupo autorizado."
    ].join("\n")
  );

  await target.send({
    embeds: [embed],
    allowedMentions: {
      parse: []
    }
  });
}

// ======================================================
// COMANDOS DE SALA
// ======================================================

async function processRoomCommand(message, args) {
  if (!message.guild) return false;

  const command = (args[0] || "").toLowerCase();

  let profileKey = null;

  if (command === "sala" && args[1]?.toLowerCase() === "ap") {
    profileKey = "ap";
  } else if (command === "sala1") {
    profileKey = "solo";
  } else if (command === "sala2") {
    profileKey = "duo";
  }

  if (!profileKey) return false;

  if (!isGuildAdmin(message.member)) {
    await message.reply("Somente a equipe autorizada pode criar registros de sala.");
    return true;
  }

  const room = createRoom(
    message.guild.id,
    profileKey,
    message.author.id
  );

  if (!room) {
    await message.reply("Não foi possível criar o registro da sala.");
    return true;
  }

  const config = getGuildConfig(message.guild.id);

  const destination = config.roomChannelId
    ? await message.guild.channels.fetch(config.roomChannelId).catch(() => null)
    : message.channel;

  if (!destination || !destination.isTextBased()) {
    await message.reply("Configure um canal de salas em `/config`.");
    return true;
  }

  await destination.send(roomStaffPanel(room));

  await message.reply(
    `${EMOJI.check} Registro criado. A equipe pode cadastrar os dados da sala pelo painel.`
  );

  return true;
}

// ======================================================
// SISTEMA DE SEGURANÇA
// ANTI-LINK, ANTI-FLOOD E ANTI-SPAM
// ======================================================

const messageHistory = new Map();

const URL_PATTERN =
  /(https?:\/\/|www\.|discord\.gg\/|discord\.com\/invite\/)/i;

function isSecurityExempt(message, config) {
  if (!message.member) return true;

  if (
    message.member.permissions.has(
      PermissionsBitField.Flags.Administrator
    )
  ) {
    return true;
  }

  if (
    config.security.exemptChannels.includes(message.channel.id)
  ) {
    return true;
  }

  return message.member.roles.cache.some(
    role => config.security.exemptRoles.includes(role.id)
  );
}

function getMessageHistoryKey(message) {
  return `${message.guild.id}:${message.author.id}`;
}

function registerMessageHistory(message) {
  const key = getMessageHistoryKey(message);

  const now = Date.now();

  const history = messageHistory.get(key) || [];

  history.push({
    content: message.content,
    timestamp: now
  });

  const filtered = history.filter(
    item => now - item.timestamp <= 10000
  );

  messageHistory.set(key, filtered);

  return filtered;
}

async function handleSecurityMessage(message) {
  if (!message.guild || message.author.bot) return false;

  const config = getGuildConfig(message.guild.id);
  const security = config.security;

  if (isSecurityExempt(message, config)) {
    return false;
  }

  const history = registerMessageHistory(message);

  let violation = null;

  if (
    security.antiLink &&
    URL_PATTERN.test(message.content)
  ) {
    violation = "Link não permitido";
  }

  if (
    !violation &&
    security.antiFlood &&
    history.length >= 6
  ) {
    violation = "Flood de mensagens";
  }

  if (
    !violation &&
    security.antiSpam
  ) {
    const repeated = history.filter(
      item =>
        item.content.trim().toLowerCase() ===
        message.content.trim().toLowerCase()
    );

    if (
      message.content.trim().length > 0 &&
      repeated.length >= 3
    ) {
      violation = "Spam de mensagens repetidas";
    }
  }

  if (!violation) return false;

  await message.delete().catch(() => {});

  await sendLog(
    message.guild,
    [
      `${EMOJI.warn} **Proteção de segurança acionada**`,
      `**Usuário:** ${message.author.tag} (\`${message.author.id}\`)`,
      `**Canal:** <#${message.channel.id}>`,
      `**Motivo:** ${violation}`,
      `**Ação configurada:** ${security.action}`
    ].join("\n")
  );

  if (security.action === "warn") {
    const warning = await message.channel.send({
      content: `${EMOJI.warn} <@${message.author.id}>, sua mensagem foi removida: ${violation}.`,
      allowedMentions: {
        users: [message.author.id]
      }
    }).catch(() => null);

    if (warning) {
      setTimeout(() => {
        warning.delete().catch(() => {});
      }, 5000);
    }
  }

  return true;
}

// ======================================================
// COMANDOS DE ADMINISTRAÇÃO DE DIÁRIOS
// ======================================================

async function processDiaryCommand(message, args) {
  if (!message.guild) return false;

  if ((args[0] || "").toLowerCase() !== "diario") {
    return false;
  }

  if (!isGuildAdmin(message.member)) {
    await message.reply("Você não tem permissão para gerenciar diários.");
    return true;
  }

  const action = (args[1] || "").toLowerCase();

  if (action === "listar") {
    const diaries = database.matches.diaries.filter(
      diary => diary.guildId === message.guild.id
    );

    const description = diaries.length
      ? diaries.map(diary =>
          `• **${diary.name}** — ${diary.mode} — ${diary.enabled ? "Aberto" : "Pausado"} — \`${diary.id}\``
        ).join("\n")
      : "Nenhum diário cadastrado.";

    await message.reply({
      embeds: [
        makeEmbed("Diários do servidor", description)
      ]
    });

    return true;
  }

  if (action === "pausar" || action === "abrir") {
    const diaryId = args[2];

    const updated = updateDiary(
      diaryId,
      message.guild.id,
      {
        enabled: action === "abrir"
      }
    );

    await message.reply(
      updated
        ? `${EMOJI.check} Diário ${action === "abrir" ? "aberto" : "pausado"}.`
        : "Diário não encontrado."
    );

    return true;
  }

  await message.reply(
    [
      "**Comandos de diário:**",
      "`!diario listar`",
      "`!diario pausar ID`",
      "`!diario abrir ID`",
      "",
      "Para criar e configurar diários, utilize `/config`."
    ].join("\n")
  );

  return true;
}

// ======================================================
// FIM DA PARTE 3
// A PARTE 4 CONTINUA ABAIXO DESTE CÓDIGO
// ======================================================// ======================================================
// ZYPHOR DIÁRIOS — PARTE 4/4
// INTERAÇÕES, COMANDOS E INICIALIZAÇÃO
// ======================================================

// ======================================================
// FUNÇÕES DE INTERAÇÃO
// ======================================================

async function replyPrivate(interaction, content) {
  const payload = {
    content,
    flags: MessageFlags.Ephemeral,
    allowedMentions: {
      parse: []
    }
  };

  if (interaction.deferred || interaction.replied) {
    return interaction.followUp(payload);
  }

  return interaction.reply(payload);
}

async function updateConfigPanel(interaction, section = null) {
  const payload = section
    ? configSectionPanel(interaction.guildId, section)
    : configMainPanel(interaction.guildId);

  return interaction.update(payload);
}

function createTextModal({
  customId,
  title,
  fields
}) {
  const modal = new ModalBuilder()
    .setCustomId(customId)
    .setTitle(title);

  for (const field of fields) {
    const input = new TextInputBuilder()
      .setCustomId(field.id)
      .setLabel(field.label)
      .setStyle(field.style || TextInputStyle.Short)
      .setRequired(field.required !== false);

    if (field.placeholder) {
      input.setPlaceholder(field.placeholder);
    }

    if (field.value) {
      input.setValue(field.value);
    }

    if (field.maxLength) {
      input.setMaxLength(field.maxLength);
    }

    if (field.minLength) {
      input.setMinLength(field.minLength);
    }

    modal.addComponents(
      new ActionRowBuilder().addComponents(input)
    );
  }

  return modal;
}

// ======================================================
// FORMULÁRIO DE CRIAÇÃO DE DIÁRIO
// ======================================================

function diaryCreateModal() {
  return createTextModal({
    customId: "diary_create_modal",
    title: "Criar diário",
    fields: [
      {
        id: "name",
        label: "Nome do diário",
        placeholder: "Ex.: Diário 4x4",
        maxLength: 80
      },
      {
        id: "description",
        label: "Descrição",
        placeholder: "Explique como funciona esse diário",
        style: TextInputStyle.Paragraph,
        required: false,
        maxLength: 800
      },
      {
        id: "mode",
        label: "Modalidade",
        placeholder: "1x1, 2x2, 3x3, 4x4 ou Mapa Aberto",
        maxLength: 30
      },
      {
        id: "schedule",
        label: "Horário",
        placeholder: "Ex.: Todos os dias às 20:00",
        maxLength: 100
      },
      {
        id: "capacity",
        label: "Quantidade de vagas",
        placeholder: "Ex.: 10",
        maxLength: 3
      }
    ]
  });
}

// ======================================================
// FORMULÁRIO DE INSCRIÇÃO
// ======================================================

function registrationModal(diaryId) {
  return createTextModal({
    customId: `registration_modal:${diaryId}`,
    title: "Solicitar inscrição",
    fields: [
      {
        id: "ffid",
        label: "Seu ID do Free Fire",
        placeholder: "Digite seu ID numérico",
        maxLength: 15,
        minLength: 5
      }
    ]
  });
}

// ======================================================
// FORMULÁRIO DE DADOS DA SALA
// ======================================================

function roomCredentialsModal(roomId) {
  return createTextModal({
    customId: `room_credentials_modal:${roomId}`,
    title: "Cadastrar dados da sala",
    fields: [
      {
        id: "roomid",
        label: "ID da sala",
        placeholder: "Digite o ID da sala",
        maxLength: 30
      },
      {
        id: "password",
        label: "Senha da sala",
        placeholder: "Digite a senha",
        maxLength: 30
      }
    ]
  });
}

// ======================================================
// FORMULÁRIO DE APARÊNCIA
// ======================================================

function appearanceModal(guildId) {
  const config = getGuildConfig(guildId);

  return createTextModal({
    customId: "appearance_modal",
    title: "Editar aparência",
    fields: [
      {
        id: "title",
        label: "Título",
        value: config.appearance.title,
        maxLength: 100
      },
      {
        id: "description",
        label: "Descrição",
        value: config.appearance.description,
        style: TextInputStyle.Paragraph,
        maxLength: 500
      }
    ]
  });
}

// ======================================================
// PUBLICAR OS PAINÉIS DOS DIÁRIOS
// ======================================================

async function publishDiaries(guild, channel) {
  const diaries = database.matches.diaries.filter(
    diary =>
      diary.guildId === guild.id &&
      diary.enabled
  );

  if (!diaries.length) {
    return {
      success: false,
      message: "Não existem diários abertos para publicar."
    };
  }

  for (const diary of diaries) {
    await channel.send(diaryPublicPanel(diary));
  }

  return {
    success: true,
    count: diaries.length
  };
}

// ======================================================
// APROVAR OU REJEITAR INSCRIÇÕES
// ======================================================

async function handleRegistrationReview(interaction, approved, registrationId) {
  if (!interaction.guild || !isGuildAdmin(interaction.member)) {
    return replyPrivate(
      interaction,
      "Você não tem permissão para revisar inscrições."
    );
  }

  const registration = reviewRegistration(
    registrationId,
    interaction.guildId,
    interaction.user.id,
    approved
  );

  if (!registration) {
    return replyPrivate(
      interaction,
      "Essa inscrição já foi revisada ou não existe."
    );
  }

  const embed = makeEmbed(
    approved ? "Inscrição aprovada" : "Inscrição rejeitada",
    [
      `**Jogador:** <@${registration.userId}>`,
      `**ID Free Fire:** \`${registration.ffId}\``,
      `**Responsável:** <@${interaction.user.id}>`,
      `**Estado:** ${approved ? "Aprovada" : "Rejeitada"}`
    ].join("\n")
  );

  await interaction.update({
    embeds: [embed],
    components: [],
    allowedMentions: {
      parse: []
    }
  });

  const thread = registration.threadId
    ? await interaction.guild.channels.fetch(
        registration.threadId
      ).catch(() => null)
    : null;

  if (thread?.isTextBased()) {
    await thread.send({
      content: approved
        ? `${EMOJI.check} Sua inscrição foi aprovada pela equipe.`
        : `${EMOJI.cross} Sua inscrição foi rejeitada pela equipe.`,
      allowedMentions: {
        parse: []
      }
    });
  }

  await sendLog(
    interaction.guild,
    `${EMOJI.eventoarena} Inscrição ${approved ? "aprovada" : "rejeitada"} de <@${registration.userId}> por <@${interaction.user.id}>.`
  );
}

// ======================================================
// TRANSFERÊNCIA DE KEY
// ======================================================

async function handleKeyTransfer(interaction, transferId, confirm) {
  const transfer = pendingTransfers.get(transferId);

  if (!transfer) {
    return replyPrivate(
      interaction,
      "Essa solicitação de transferência não existe mais."
    );
  }

  if (
    interaction.user.id !== transfer.buyerId ||
    interaction.guildId !== transfer.newGuildId
  ) {
    return replyPrivate(
      interaction,
      "Somente o comprador pode confirmar essa transferência no novo servidor."
    );
  }

  if (Date.now() - transfer.createdAt > 10 * 60 * 1000) {
    pendingTransfers.delete(transferId);

    return replyPrivate(
      interaction,
      "Essa solicitação expirou. Tente novamente."
    );
  }

  if (!confirm) {
    pendingTransfers.delete(transferId);

    return interaction.update({
      embeds: [
        makeEmbed(
          "Transferência cancelada",
          "A KEY continua vinculada ao servidor anterior."
        )
      ],
      components: []
    });
  }

  const license = database.keys.keys.find(
    key => key.id === transfer.licenseId
  );

  if (
    !license ||
    license.status === "revoked" ||
    license.guildId !== transfer.oldGuildId
  ) {
    pendingTransfers.delete(transferId);

    return replyPrivate(
      interaction,
      "A licença mudou desde a solicitação. Faça uma nova consulta."
    );
  }

  if (
    license.expiresAt &&
    new Date(license.expiresAt) <= new Date()
  ) {
    pendingTransfers.delete(transferId);

    return replyPrivate(
      interaction,
      "A licença expirou e não pode ser transferida."
    );
  }

  const oldGuildId = license.guildId;

  license.transferHistory.push({
    from: oldGuildId,
    to: transfer.newGuildId,
    date: timestamp(),
    performedBy: interaction.user.id
  });

  license.guildId = transfer.newGuildId;
  license.status = "active";

  database.data.statistics.transfers++;

  await saveJSON("keys");
  await saveJSON("data");

  pendingTransfers.delete(transferId);

  const oldGuild = client.guilds.cache.get(oldGuildId);

  if (oldGuild) {
    await oldGuild.leave().catch(error => {
      console.error("[KEY] Não foi possível sair do servidor anterior:", error);
    });
  }

  await interaction.update({
    embeds: [
      makeEmbed(
        "Transferência concluída",
        [
          `${EMOJI.check} A KEY foi vinculada ao novo servidor.`,
          "",
          `**Servidor anterior:** \`${oldGuildId}\``,
          `**Novo servidor:** \`${transfer.newGuildId}\``,
          `**Expiração mantida:** ${formatDate(license.expiresAt)}`
        ].join("\n")
      )
    ],
    components: []
  });
}

// ======================================================
// EVENTO DE INICIALIZAÇÃO
// ======================================================

client.once(Events.ClientReady, async readyClient => {
  console.log("------------------------------------");
  console.log("ZYPhor Diários iniciado.");
  console.log(`Bot: ${readyClient.user.tag}`);
  console.log(`Servidores: ${readyClient.guilds.cache.size}`);
  console.log("------------------------------------");

  await registerConfigCommand();

  database.data.createdAt ||= timestamp();

  await saveJSON("data").catch(console.error);
});

// ======================================================
// ENTRADA E SAÍDA DE SERVIDORES
// ======================================================

client.on(Events.GuildCreate, async guild => {
  database.data.statistics.guildsJoined++;

  getGuildConfig(guild.id);

  await saveJSON("data");
  await saveJSON("guilds");

  console.log(`[SERVIDOR] Entrei em ${guild.name} (${guild.id})`);
});

client.on(Events.GuildDelete, async guild => {
  database.data.statistics.guildsLeft++;

  await saveJSON("data");

  console.log(`[SERVIDOR] Saí de ${guild.name} (${guild.id})`);
});

// ======================================================
// COMANDOS DE TEXTO
// ======================================================

client.on(Events.MessageCreate, async message => {
  try {
    if (message.author.bot) return;

    if (message.guild) {
      const blocked = await handleSecurityMessage(message);

      if (blocked) return;
    }

    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content
      .slice(PREFIX.length)
      .trim()
      .split(/\s+/);

    const command = (args[0] || "").toLowerCase();

    if (!command) return;

    // PAINEL GERAL DO PROPRIETÁRIO
    if (command === "painel" && args[1]?.toLowerCase() === "geral") {
      if (!isOwner(message.author.id)) {
        return message.reply("Somente o proprietário do bot pode abrir esse painel.");
      }

      return message.reply(ownerPanel(0));
    }

    // SISTEMA DE KEY
    const keyHandled = await processKeyCommand(message, args);

    if (keyHandled) return;

    // ATIVAR KEY
    const useKeyHandled = await processUseKey(message, args);

    if (useKeyHandled) return;

    // SISTEMA DE SALAS
    const roomHandled = await processRoomCommand(message, args);

    if (roomHandled) return;

    // SISTEMA DE DIÁRIOS
    const diaryHandled = await processDiaryCommand(message, args);

    if (diaryHandled) return;

    // AJUDA
    if (command === "ajuda") {
      return message.reply({
        embeds: [
          makeEmbed(
            "ZYPhor Diários • Ajuda",
            [
              "**Servidor:**",
              "`/config` — Configurações",
              "`!diario listar` — Listar diários",
              "`!diario pausar ID` — Pausar diário",
              "`!diario abrir ID` — Abrir diário",
              "`!sala ap` — Criar registro de sala AP",
              "`!sala1` — Criar registro de sala Solo",
              "`!sala2` — Criar registro de sala Duo",
              "",
              "**Proprietário do bot:**",
              "`!painel geral` — Painel geral",
              "`!criarkey ID [dias]` — Criar KEY",
              "`!listarkeys` — Listar KEYs",
              "`!consultarkey KEY` — Consultar KEY",
              "`!renovarkey KEY DIAS` — Renovar KEY",
              "`!revogarkey KEY motivo` — Revogar KEY",
              "`!consultarcomprador ID` — Consultar comprador",
              "",
              "**Ativação:**",
              "`!usar key CÓDIGO` — Ativar KEY"
            ].join("\n")
          )
        ]
      });
    }

  } catch (error) {
    console.error("[MESSAGE]", error);

    if (message.channel?.isTextBased()) {
      await message.reply(
        "Ocorreu um erro ao executar esse comando."
      ).catch(() => {});
    }
  }
});

// ======================================================
// INTERAÇÕES DE BOTÕES E MENUS
// ======================================================

client.on(Events.InteractionCreate, async interaction => {
  try {
    // ==================================================
    // SLASH COMMAND /CONFIG
    // ==================================================

    if (interaction.isChatInputCommand()) {
      if (interaction.commandName !== "config") return;

      if (!interaction.guild) {
        return replyPrivate(
          interaction,
          "Esse comando só pode ser usado dentro de um servidor."
        );
      }

      if (!isGuildAdmin(interaction.member)) {
        return replyPrivate(
          interaction,
          "Você não tem permissão para abrir essa configuração."
        );
      }

      if (!hasValidLicense(interaction.guildId)) {
        return replyPrivate(
          interaction,
          "Este servidor não possui uma licença ativa. O proprietário deve ativar uma KEY."
        );
      }

      return interaction.reply({
        ...configMainPanel(interaction.guildId),
        flags: MessageFlags.Ephemeral
      });
    }

    // ==================================================
    // BOTÕES
    // ==================================================

    if (interaction.isButton()) {
      const id = interaction.customId;

      // PAINEL GERAL
      if (id.startsWith("ownerpanel_")) {
        if (!isOwner(interaction.user.id)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const footer = interaction.message.embeds[0]?.footer?.text || "";
        const match = footer.match(/Página (\d+)\/(\d+)/);

        const currentPage = match
          ? Number(match[1]) - 1
          : 0;

        let nextPage = currentPage;

        if (id === "ownerpanel_back") {
          nextPage--;
        } else if (id === "ownerpanel_next") {
          nextPage++;
        } else if (id === "ownerpanel_close") {
          return interaction.update({
            content: "Painel fechado.",
            embeds: [],
            components: []
          });
        }

        nextPage = Math.max(
          0,
          Math.min(nextPage, OWNER_PANEL_PAGES.length - 1)
        );

        return interaction.update(ownerPanel(nextPage));
      }

      // TRANSFERÊNCIA DE KEY
      if (id.startsWith("keytransfer_confirm:")) {
        return handleKeyTransfer(
          interaction,
          id.split(":")[1],
          true
        );
      }

      if (id.startsWith("keytransfer_cancel:")) {
        return handleKeyTransfer(
          interaction,
          id.split(":")[1],
          false
        );
      }

      // CONFIGURAÇÃO
      if (id === "config_back") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        return updateConfigPanel(interaction);
      }

      if (id === "diary_create") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        return interaction.showModal(diaryCreateModal());
      }

      if (id === "diary_publish") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const config = getGuildConfig(interaction.guildId);

        if (!config.registrationChannelId) {
          return replyPrivate(
            interaction,
            "Configure primeiro o canal de inscrições."
          );
        }

        const channel = await interaction.guild.channels.fetch(
          config.registrationChannelId
        ).catch(() => null);

        if (!channel || !channel.isTextBased()) {
          return replyPrivate(
            interaction,
            "O canal de inscrições não foi encontrado."
          );
        }

        await interaction.deferReply({
          flags: MessageFlags.Ephemeral
        });

        const result = await publishDiaries(
          interaction.guild,
          channel
        );

        return interaction.editReply(
          result.success
            ? `${EMOJI.check} ${result.count} painel(is) publicado(s).`
            : result.message
        );
      }

      // ABRIR FORMULÁRIO DE DADOS DA SALA
      if (id.startsWith("room_credentials:")) {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const roomId = id.split(":")[1];
        const room = getRoom(roomId, interaction.guildId);

        if (!room) {
          return replyPrivate(interaction, "Registro de sala não encontrado.");
        }

        return interaction.showModal(
          roomCredentialsModal(roomId)
        );
      }

      // CANCELAR SALA
      if (id.startsWith("room_cancel:")) {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const roomId = id.split(":")[1];
        const room = getRoom(roomId, interaction.guildId);

        if (!room) {
          return replyPrivate(interaction, "Sala não encontrada.");
        }

        room.status = "cancelled";
        room.cancelledAt = timestamp();
        room.cancelledBy = interaction.user.id;

        await saveJSON("rooms");

        return interaction.update({
          embeds: [
            makeEmbed(
              "Sala cancelada",
              `O registro da sala **${room.profileName}** foi cancelado.`
            )
          ],
          components: []
        });
      }

      // CRIAR REGISTROS DE SALA PELO /CONFIG
      if (
        id === "room_create_ap" ||
        id === "room_create_solo" ||
        id === "room_create_duo"
      ) {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const profileKey = id === "room_create_ap"
          ? "ap"
          : id === "room_create_solo"
            ? "solo"
            : "duo";

        const room = createRoom(
          interaction.guildId,
          profileKey,
          interaction.user.id
        );

        return interaction.reply({
          ...roomStaffPanel(room),
          flags: MessageFlags.Ephemeral
        });
      }

      // SEGURANÇA
      if (id.startsWith("security_toggle_")) {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const config = getGuildConfig(interaction.guildId);
        const security = config.security;

        const type = id.replace("security_toggle_", "");

        if (type === "link") {
          security.antiLink = !security.antiLink;
        } else if (type === "flood") {
          security.antiFlood = !security.antiFlood;
        } else if (type === "spam") {
          security.antiSpam = !security.antiSpam;
        }

        await saveJSON("guilds");

        return interaction.update(
          configSectionPanel(interaction.guildId, "security")
        );
      }

      if (id === "security_action") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const config = getGuildConfig(interaction.guildId);

        config.security.action =
          config.security.action === "delete"
            ? "warn"
            : "delete";

        await saveJSON("guilds");

        return interaction.update(
          configSectionPanel(interaction.guildId, "security")
        );
      }

      // APARÊNCIA
      if (id === "appearance_edit") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        return interaction.showModal(
          appearanceModal(interaction.guildId)
        );
      }

      // INSCRIÇÃO
      if (id.startsWith("diary_register:")) {
        const diaryId = id.split(":")[1];
        const diary = findDiary(diaryId, interaction.guildId);

        if (!diary || !diary.enabled) {
          return replyPrivate(
            interaction,
            "Esse diário não está disponível."
          );
        }

        return interaction.showModal(
          registrationModal(diaryId)
        );
      }

      // APROVAR INSCRIÇÃO
      if (id.startsWith("registration_approve:")) {
        const registrationId = id.split(":")[1];

        return handleRegistrationReview(
          interaction,
          true,
          registrationId
        );
      }

      // REJEITAR INSCRIÇÃO
      if (id.startsWith("registration_reject:")) {
        const registrationId = id.split(":")[1];

        return handleRegistrationReview(
          interaction,
          false,
          registrationId
        );
      }
    }

    // ==================================================
    // MENUS DE SELEÇÃO
    // ==================================================

    if (interaction.isStringSelectMenu()) {
      const id = interaction.customId;

      if (!isGuildAdmin(interaction.member)) {
        return replyPrivate(interaction, "Acesso negado.");
      }

      if (id === "config_section") {
        return updateConfigPanel(
          interaction,
          interaction.values[0]
        );
      }

      if (id === "diary_manage_select") {
        const diaryId = interaction.values[0];
        const diary = findDiary(diaryId, interaction.guildId);

        if (!diary) {
          return replyPrivate(interaction, "Diário não encontrado.");
        }

        const embed = makeEmbed(
          `Gerenciar • ${diary.name}`,
          [
            `**Modalidade:** ${diary.mode}`,
            `**Horário:** ${diary.schedule}`,
            `**Vagas:** ${diary.capacity}`,
            `**Estado:** ${diary.enabled ? "Aberto" : "Pausado"}`,
            `**ID:** \`${diary.id}\``
          ].join("\n")
        );

        const row = new ActionRowBuilder().addComponents(
          makeButton(
            `diary_toggle:${diary.id}`,
            diary.enabled ? "Pausar" : "Abrir",
            diary.enabled ? EMOJI.lock : EMOJI.check
          ),
          makeButton(
            "config_back",
            "Voltar",
            EMOJI.back
          )
        );

        return interaction.update({
          embeds: [embed],
          components: [row]
        });
      }
    }

    // ==================================================
    // SELETORES DE CARGOS
    // ==================================================

    if (interaction.isRoleSelectMenu()) {
      if (!isGuildAdmin(interaction.member)) {
        return replyPrivate(interaction, "Acesso negado.");
      }

      const config = getGuildConfig(interaction.guildId);
      const roleId = interaction.values[0];

      if (interaction.customId === "config_role_admin") {
        config.adminRoleId = roleId;
      } else if (interaction.customId === "config_role_staff") {
        config.staffRoleId = roleId;
      } else if (interaction.customId === "config_role_ss") {
        config.ssRoleId = roleId;
      }

      await saveJSON("guilds");

      return interaction.update(
        configSectionPanel(interaction.guildId, "roles")
      );
    }

    // ==================================================
    // SELETORES DE CANAIS
    // ==================================================

    if (interaction.isChannelSelectMenu()) {
      if (!isGuildAdmin(interaction.member)) {
        return replyPrivate(interaction, "Acesso negado.");
      }

      const config = getGuildConfig(interaction.guildId);
      const channelId = interaction.values[0];

      if (interaction.customId === "config_channel_registration") {
        config.registrationChannelId = channelId;
      } else if (interaction.customId === "config_channel_logs") {
        config.logsChannelId = channelId;
      } else if (interaction.customId === "config_channel_rooms") {
        config.roomChannelId = channelId;
      } else if (interaction.customId === "config_channel_black") {
        config.blackChannelId = channelId;
      }

      await saveJSON("guilds");

      return interaction.update(
        configSectionPanel(interaction.guildId, "channels")
      );
    }

    // ==================================================
    // ENVIO DOS MODAIS
    // ==================================================

    if (interaction.isModalSubmit()) {
      const id = interaction.customId;

      // CRIAR DIÁRIO
      if (id === "diary_create_modal") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const name = interaction.fields.getTextInputValue("name");
        const description = interaction.fields.getTextInputValue("description");
        const mode = interaction.fields.getTextInputValue("mode");
        const schedule = interaction.fields.getTextInputValue("schedule");
        const capacity = Number(
          interaction.fields.getTextInputValue("capacity")
        );

        const allowedModes = [
          "1x1",
          "2x2",
          "3x3",
          "4x4",
          "mapa aberto"
        ];

        if (
          !allowedModes.includes(mode.trim().toLowerCase()) ||
          !Number.isInteger(capacity) ||
          capacity < 1 ||
          capacity > 100
        ) {
          return replyPrivate(
            interaction,
            "Modalidade ou quantidade de vagas inválida."
          );
        }

        const diary = createDiary({
          guildId: interaction.guildId,
          name,
          description,
          mode,
          schedule,
          capacity
        });

        diary.createdBy = interaction.user.id;

        await saveJSON("matches");

        return replyPrivate(
          interaction,
          `${EMOJI.check} Diário **${diary.name}** criado com sucesso.`
        );
      }

      // INSCRIÇÃO
      if (id.startsWith("registration_modal:")) {
        const diaryId = id.split(":")[1];
        const ffId = interaction.fields.getTextInputValue("ffid");

        const result = await createRegistration(
          interaction,
          diaryId,
          ffId
        );

        if (!result.success) {
          return replyPrivate(interaction, result.message);
        }

        await interaction.deferReply({
          flags: MessageFlags.Ephemeral
        });

        try {
          await createRegistrationThread(
            interaction.guild,
            result.registration
          );

          await sendLog(
            interaction.guild,
            `${EMOJI.eventoarena} Nova inscrição de <@${interaction.user.id}>.`
          );

          return interaction.editReply(
            `${EMOJI.check} Solicitação enviada! A equipe vai analisar sua inscrição no tópico privado.`
          );

        } catch (error) {
          console.error("[INSCRIÇÃO] Erro ao criar tópico:", error);

          result.registration.status = "cancelled";

          await saveJSON("matches");

          return interaction.editReply(
            "Não foi possível criar seu tópico privado. A equipe precisa verificar as permissões do bot."
          );
        }
      }

      // DADOS DA SALA
      if (id.startsWith("room_credentials_modal:")) {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const roomId = id.split(":")[1];
        const room = getRoom(roomId, interaction.guildId);

        if (!room) {
          return replyPrivate(interaction, "Registro de sala não encontrado.");
        }

        const code = interaction.fields.getTextInputValue("roomid");
        const password = interaction.fields.getTextInputValue("password");

        if (!setRoomCredentials(room, code, password)) {
          return replyPrivate(
            interaction,
            "ID ou senha inválidos."
          );
        }

        await interaction.deferReply({
          flags: MessageFlags.Ephemeral
        });

        try {
          await publishRoomCredentials(
            interaction.guild,
            room
          );

          return interaction.editReply(
            `${EMOJI.check} Dados cadastrados e publicados no canal configurado.`
          );

        } catch (error) {
          console.error("[SALA] Erro ao publicar:", error);

          return interaction.editReply(
            "Os dados foram salvos, mas não foi possível publicar. Confira o canal configurado."
          );
        }
      }

      // APARÊNCIA
      if (id === "appearance_modal") {
        if (!isGuildAdmin(interaction.member)) {
          return replyPrivate(interaction, "Acesso negado.");
        }

        const config = getGuildConfig(interaction.guildId);

        config.appearance.title = safeText(
          interaction.fields.getTextInputValue("title"),
          100
        );

        config.appearance.description = safeText(
          interaction.fields.getTextInputValue("description"),
          500
        );

        await saveJSON("guilds");

        return replyPrivate(
          interaction,
          `${EMOJI.check} Aparência atualizada.`
        );
      }
    }

  } catch (error) {
    console.error("[INTERACTION]", error);

    if (interaction.isRepliable()) {
      await replyPrivate(
        interaction,
        "Ocorreu um erro ao processar essa interação."
      ).catch(() => {});
    }
  }
});

// ======================================================
// FINALIZAÇÃO E INICIALIZAÇÃO
// ======================================================

async function startBot() {
  if (!TOKEN) {
    console.error(
      "[ERRO] Configure a variável DISCORD_TOKEN na hospedagem."
    );

    process.exit(1);
  }

  loadDatabase();

  console.log("[DATABASE] Arquivos JSON carregados.");

  await client.login(TOKEN);
}

process.on("unhandledRejection", error => {
  console.error("[ERRO NÃO TRATADO]", error);
});

process.on("uncaughtException", error => {
  console.error("[ERRO CRÍTICO]", error);
});

startBot().catch(error => {
  console.error("[INICIALIZAÇÃO]", error);
  process.exit(1);
});

// ======================================================
// FIM DO INDEX.JS
// ======================================================
