
const {
  Client,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

// ============================================================
// ZYPhor Diários
// Node.js 20+ | discord.js 14.25+
// Variáveis: DISCORD_TOKEN e CLIENT_ID
// Opcional: GUILD_ID para registrar /config no servidor de teste
// ============================================================

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const TEST_GUILD_ID = process.env.GUILD_ID || null;

if (!TOKEN || !CLIENT_ID) {
  console.error(
    "ERRO: configure DISCORD_TOKEN e CLIENT_ID nas variáveis da hospedagem."
  );
  process.exit(1);
}

const OWNER_ID = "1533306874513068093";
const ROOT = __dirname;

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
      ap: {
        name: "Sala AP",
        mode: "4x4",
        map: "Bermuda normal",
        weapons: [
          "Águia do Deserto (AG)",
          "XM8",
          "UMP"
        ],
        vest: 3,
        helmet: 2,
        repairKit: true,
        mushroom: true,
        iceWalls: 3,
        money: 999,
        airdrops: false,
        events: false,
        portableShop: false,
        supplyBoxes: false
      },

      solo: {
        name: "Mapa Aberto Solo",
        mode: "Solo",
        spectators: 0
      },

      duo: {
        name: "Mapa Aberto Duo",
        mode: "Duo",
        spectators: 0
      }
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

// ============================================================
// EMOJIS PERSONALIZADOS
// ============================================================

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
  mob: "<:plataforma_mob:1578850802284363846>",
  plus: "<:plus:1578850829811589310>",
  ponto: "<:ponto_orange:1578850831049031863>",
  proibicao: "<:proibicao:1578850809054105746>",

  // Este emoji representa ACEITAR/APROVAR.
  aceitar: "<:role:1578850823553810645>",

  sair: "<:sair:1578850825516748921>",
  sala: "<:sala:1578273040595292323>",
  settings: "<:settings:1578850827571831835>",
  trash: "<:trash:1578850805723955292>",
  warn: "<:warn:1578850807078723626>"
};

// ============================================================
// CLIENTE DISCORD
// ============================================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],

  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.GuildMember
  ]
});

// ============================================================
// SISTEMA DE ARQUIVOS JSON
// ============================================================

const writeQueues = new Map();
const cache = {};

function ensureFiles() {
  for (const [key, filename] of Object.entries(FILES)) {
    const filePath = path.join(ROOT, filename);

    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(
        filePath,
        JSON.stringify(DEFAULTS[key], null, 2)
      );
    }

    try {
      cache[key] = JSON.parse(
        fs.readFileSync(filePath, "utf8")
      );
    } catch (error) {
      console.error(
        `Não foi possível ler ${filename}:`,
        error.message
      );

      throw new Error(
        `Corrija o arquivo ${filename} antes de iniciar.`
      );
    }
  }
}

function getData(name) {
  return cache[name];
}

function saveData(name) {
  const previous =
    writeQueues.get(name) || Promise.resolve();

  const next = previous.then(async () => {
    const target = path.join(ROOT, FILES[name]);
    const temp = `${target}.tmp`;

    await fs.promises.writeFile(
      temp,
      JSON.stringify(cache[name], null, 2)
    );

    await fs.promises.rename(temp, target);
  });

  writeQueues.set(
    name,
    next.catch(error => {
      console.error(`Falha ao salvar ${name}:`, error);
    })
  );

  return next;
}

// ============================================================
// LOGS
// ============================================================

function logEvent(
  guildId,
  actorId,
  action,
  details = {}
) {
  const entries = getData("logs").entries;

  entries.unshift({
    id: crypto.randomUUID(),
    guildId: guildId || null,
    actorId: actorId || null,
    action,
    details,
    createdAt: new Date().toISOString()
  });

  if (entries.length > 5000) {
    entries.length = 5000;
  }

  saveData("logs");
}

// ============================================================
// PERMISSÕES GLOBAIS
// ============================================================

function isOwner(userId) {
  return userId === OWNER_ID;
}

// ============================================================
// CONFIGURAÇÃO INDIVIDUAL DE CADA SERVIDOR
// ============================================================

function getGuildConfig(guildId) {
  const all = getData("guilds").guilds;

  if (!all[guildId]) {
    all[guildId] = {
      enabled: true,

      createdAt: new Date().toISOString(),

      channels: {
        registrations: null,
        logs: null,
        black: null,
        tickets: null,
        rooms: null
      },

      roles: {
        admin: null,
        support: null,
        staff: null
      },

      security: {
        antiLink: false,
        antiFlood: false,
        antiSpam: false,

        exemptRoles: [],
        exemptChannels: [],

        floodWindowMs: 6000,
        floodMax: 5,

        spamWindowMs: 12000,
        spamMax: 3
      },

      appearance: {
        title: "ZYPhor Diários",
        description: "Painel de organização de partidas."
      },

      modalities: [
        "1x1",
        "2x2",
        "3x3",
        "4x4",
        "Mapa Aberto"
      ],

      schedules: [],
      registrationsOpen: false,
      claimedSessions: {},
      tickets: {}
    };

    saveData("guilds");
  }

  return all[guildId];
}

// ============================================================
// VERIFICAÇÃO DE CARGOS
// ============================================================

function isGuildAdmin(member, config) {
  if (!member) return false;

  if (
    member.permissions?.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    return true;
  }

  return Boolean(
    config.roles.admin &&
    member.roles?.cache?.has(config.roles.admin)
  );
}

function isStaff(member, config) {
  if (isGuildAdmin(member, config)) {
    return true;
  }

  return Boolean(
    (
      config.roles.staff &&
      member.roles?.cache?.has(config.roles.staff)
    ) ||
    (
      config.roles.support &&
      member.roles?.cache?.has(config.roles.support)
    )
  );
}
// ============================================================
// LICENÇAS / KEYS
// ============================================================

function generateKey() {
  const part = () =>
    crypto.randomBytes(2).toString("hex").toUpperCase();

  return `ZYPH-${part()}-${part()}-${part()}-${part()}`;
}

function findKey(code) {
  return getData("keys").keys.find(
    key => key.code === String(code).toUpperCase()
  );
}

function isKeyActive(key) {
  if (!key || key.status !== "active") return false;

  if (!key.activatedAt || !key.expiresAt) return false;

  return new Date(key.expiresAt).getTime() > Date.now();
}

function hasGuildLicense(guildId) {
  return getData("keys").keys.some(key =>
    key.guildId === guildId &&
    isKeyActive(key)
  );
}

function createKey(buyerId, durationDays = 30, note = "", invite = "") {
  const days = Math.max(
    1,
    Math.min(3650, Number(durationDays) || 30)
  );

  const key = {
    id: crypto.randomUUID(),
    code: generateKey(),
    buyerId: String(buyerId),
    guildId: null,
    status: "unused",
    durationDays: days,
    createdAt: new Date().toISOString(),
    activatedAt: null,
    expiresAt: null,
    note: String(note).slice(0, 500),
    invite: String(invite).slice(0, 300),
    transferHistory: [],
    revokedAt: null,
    revokeReason: null
  };

  getData("keys").keys.push(key);

  getData("data").statistics.keysCreated++;

  saveData("keys");
  saveData("data");

  logEvent(null, OWNER_ID, "KEY_CREATED", {
    buyerId,
    durationDays: days
  });

  return key;
}

function activateKey(key, guildId) {
  if (!key || key.status !== "unused") {
    return {
      success: false,
      message: "Essa KEY não está disponível para ativação."
    };
  }

  const alreadyUsed = getData("keys").keys.some(item =>
    item.guildId === guildId &&
    isKeyActive(item)
  );

  if (alreadyUsed) {
    return {
      success: false,
      message: "Este servidor já possui uma KEY ativa."
    };
  }

  const now = new Date();
  const expires = new Date(
    now.getTime() + key.durationDays * 86400000
  );

  key.guildId = guildId;
  key.status = "active";
  key.activatedAt = now.toISOString();
  key.expiresAt = expires.toISOString();

  saveData("keys");

  logEvent(guildId, key.buyerId, "KEY_ACTIVATED", {
    keyId: key.id
  });

  return {
    success: true,
    message: "KEY ativada com sucesso."
  };
}

function revokeKey(key, reason = "Sem motivo informado") {
  if (!key) return false;

  key.status = "revoked";
  key.revokedAt = new Date().toISOString();
  key.revokeReason = String(reason).slice(0, 500);

  getData("data").statistics.keysRevoked++;

  saveData("keys");
  saveData("data");

  logEvent(key.guildId, OWNER_ID, "KEY_REVOKED", {
    keyId: key.id,
    reason
  });

  return true;
}

function renewKey(key, days = 30) {
  if (!key || key.status !== "active") return false;

  const amount = Math.max(
    1,
    Math.min(3650, Number(days) || 30)
  );

  const currentExpiry = new Date(key.expiresAt).getTime();
  const base = Math.max(currentExpiry, Date.now());

  key.expiresAt = new Date(
    base + amount * 86400000
  ).toISOString();

  saveData("keys");

  logEvent(key.guildId, OWNER_ID, "KEY_RENEWED", {
    keyId: key.id,
    addedDays: amount
  });

  return true;
}

// ============================================================
// COMPONENTES V2 - UTILITÁRIOS
// ============================================================

function makeContainer(title, description = "") {
  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `# ${title}\n${description}`
    )
  );

  return container;
}

function addSeparator(container) {
  container.addSeparatorComponents(
    new SeparatorBuilder()
  );

  return container;
}

function addText(container, content) {
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content)
  );

  return container;
}

function makeButton(label, customId, emoji = null) {
  const button = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(ButtonStyle.Secondary);

  if (emoji) button.setEmoji(emoji);

  return button;
}

function makeRow(...buttons) {
  return new ActionRowBuilder().addComponents(buttons);
}

function ephemeralPayload(components) {
  return {
    components,
    flags:
      MessageFlags.IsComponentsV2 |
      MessageFlags.Ephemeral
  };
}

// ============================================================
// PAINEL GLOBAL DO PROPRIETÁRIO
// ============================================================

function ownerPanel(page = 0) {
  const data = getData("data");
  const keys = getData("keys").keys;
  const guilds = client.guilds.cache;

  const activeKeys = keys.filter(isKeyActive).length;
  const unusedKeys = keys.filter(k => k.status === "unused").length;
  const revokedKeys = keys.filter(k => k.status === "revoked").length;

  const container = makeContainer(
    "ZYPhor • Central global",
    "Painel exclusivo do proprietário principal."
  );

  addSeparator(container);

  if (page === 0) {
    addText(container,
      `## ${EMOJI.controle} Dashboard\n` +
      `**Servidores:** ${guilds.size}\n` +
      `**KEYs ativas:** ${activeKeys}\n` +
      `**KEYs disponíveis:** ${unusedKeys}\n` +
      `**KEYs revogadas:** ${revokedKeys}\n` +
      `**Manutenção:** ${data.maintenance ? "Ativada" : "Desativada"}\n` +
      `**Transferências:** ${data.statistics.transfers}`
    );
  }

  if (page === 1) {
    addText(container,
      `## ${EMOJI.lock} Gerenciador de KEYs\n` +
      `**Criadas:** ${data.statistics.keysCreated}\n` +
      `**Ativas:** ${activeKeys}\n` +
      `**Revogadas:** ${revokedKeys}\n\n` +
      "Use os comandos de proprietário para criar, consultar, renovar ou revogar licenças."
    );
  }

  if (page === 2) {
    const serverList = [...guilds.values()]
      .slice(0, 15)
      .map(guild => `• **${guild.name}** — \`${guild.id}\``);

    addText(container,
      `## ${EMOJI.sala} Servidores conectados\n` +
      (serverList.length
        ? serverList.join("\n")
        : "Nenhum servidor conectado.")
    );
  }

  if (page === 3) {
    addText(container,
      `## ${EMOJI.settings} Controle do bot\n` +
      `**Status:** ${data.botStatus}\n` +
      `**Manutenção:** ${data.maintenance ? "Ativada" : "Desativada"}\n\n` +
      "A manutenção bloqueia os recursos de uso comum, preservando os comandos administrativos."
    );
  }

  const pages = [
    "Dashboard",
    "KEYs",
    "Servidores",
    "Controle"
  ];

  const row = makeRow(
    makeButton("Voltar", "owner_prev", EMOJI.back),
    makeButton(`${page + 1}/${pages.length}`, "owner_page_info"),
    makeButton("Próximo", "owner_next", EMOJI.plus)
  );

  container.addActionRowComponents(row);

  if (page === 3) {
    container.addActionRowComponents(
      makeRow(
        makeButton(
          data.maintenance ? "Desativar manutenção" : "Ativar manutenção",
          "owner_toggle_maintenance",
          EMOJI.settings
        )
      )
    );
  }

  return [container];
}

// ============================================================
// PAINEL DE CONFIGURAÇÃO DO SERVIDOR
// ============================================================

function configPanel(guildId, page = "home") {
  const config = getGuildConfig(guildId);

  const container = makeContainer(
    "ZYPhor • Configuração",
    `Servidor: **${client.guilds.cache.get(guildId)?.name || "Servidor"}**`
  );

  addSeparator(container);

  if (page === "home") {
    addText(container,
      "## Categorias de configuração\n" +
      "Escolha uma área para configurar os sistemas deste servidor.\n\n" +
      `${EMOJI.eventoarena} **Diários:** modalidades, horários e inscrições\n` +
      `${EMOJI.role || EMOJI.aceitar} **Cargos:** ADM, equipe e suporte\n` +
      `${EMOJI.sala} **Salas:** configurações e canais\n` +
      `${EMOJI.lock} **Segurança:** anti-link, anti-flood e anti-spam\n` +
      `${EMOJI.comentarios} **Tickets:** atendimento e registros\n` +
      `${EMOJI.settings} **Aparência:** título e descrição\n` +
      `${EMOJI.warn} **BLACK:** registros e análises\n` +
      `${EMOJI.controle} **Logs:** canal de registros`
    );

    const menu = new StringSelectMenuBuilder()
      .setCustomId("config_section")
      .setPlaceholder("Selecione uma categoria")
      .addOptions(
        {
          label: "Diários e inscrições",
          value: "diaries",
          emoji: "📋"
        },
        {
          label: "Cargos e permissões",
          value: "roles",
          emoji: "👥"
        },
        {
          label: "Canais",
          value: "channels",
          emoji: "📁"
        },
        {
          label: "Segurança",
          value: "security",
          emoji: "🔒"
        },
        {
          label: "Salas",
          value: "rooms",
          emoji: "🎮"
        },
        {
          label: "Tickets",
          value: "tickets",
          emoji: "🎫"
        },
        {
          label: "Aparência",
          value: "appearance",
          emoji: "🎨"
        },
        {
          label: "BLACK",
          value: "black",
          emoji: "⚠️"
        },
        {
          label: "Logs",
          value: "logs",
          emoji: "📝"
        }
      );

    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(menu)
    );
  }

  if (page === "diaries") {
    addText(container,
      `## ${EMOJI.eventoarena} Diários e inscrições\n` +
      `**Modalidades:** ${config.modalities.join(", ") || "Nenhuma"}\n` +
      `**Horários cadastrados:** ${config.schedules.length}\n` +
      `**Inscrições:** ${config.registrationsOpen ? "Abertas" : "Fechadas"}`
    );

    container.addActionRowComponents(
      makeRow(
        makeButton("Adicionar modalidade", "config_add_modality", EMOJI.adicionar),
        makeButton("Adicionar horário", "config_add_schedule", EMOJI.clock)
      )
    );

    container.addActionRowComponents(
      makeRow(
        makeButton(
          config.registrationsOpen ? "Fechar inscrições" : "Abrir inscrições",
          "config_toggle_registrations",
          EMOJI.settings
        )
      )
    );
  }

  if (page === "roles") {
    addText(container,
      `## ${EMOJI.aceitar} Cargos\n` +
      `**ADM:** ${config.roles.admin ? `<@&${config.roles.admin}>` : "Não definido"}\n` +
      `**Equipe:** ${config.roles.staff ? `<@&${config.roles.staff}>` : "Não definido"}\n` +
      `**Suporte:** ${config.roles.support ? `<@&${config.roles.support}>` : "Não definido"}`
    );

    const menu = new StringSelectMenuBuilder()
      .setCustomId("config_role_select")
      .setPlaceholder("Escolha qual cargo configurar")
      .addOptions(
        { label: "Cargo ADM", value: "admin" },
        { label: "Cargo da equipe", value: "staff" },
        { label: "Cargo de suporte", value: "support" }
      );

    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(menu)
    );
  }

  if (page === "channels") {
    addText(container,
      "## Canais do servidor\n" +
      Object.entries(config.channels)
        .map(([name, id]) =>
          `**${name}:** ${id ? `<#${id}>` : "Não definido"}`
        )
        .join("\n")
    );

    const menu = new StringSelectMenuBuilder()
      .setCustomId("config_channel_select")
      .setPlaceholder("Escolha qual canal configurar")
      .addOptions(
        { label: "Inscrições", value: "registrations" },
        { label: "Logs", value: "logs" },
        { label: "BLACK", value: "black" },
        { label: "Tickets", value: "tickets" },
        { label: "Salas", value: "rooms" }
      );

    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(menu)
    );
  }

  if (page === "security") {
    const security = config.security;

    addText(container,
      `## ${EMOJI.lock} Segurança\n` +
      `**Anti-link:** ${security.antiLink ? "Ativado" : "Desativado"}\n` +
      `**Anti-flood:** ${security.antiFlood ? "Ativado" : "Desativado"}\n` +
      `**Anti-spam:** ${security.antiSpam ? "Ativado" : "Desativado"}\n\n` +
      "Configure cada proteção individualmente."
    );

    container.addActionRowComponents(
      makeRow(
        makeButton("Anti-link", "security_toggle_link"),
        makeButton("Anti-flood", "security_toggle_flood"),
        makeButton("Anti-spam", "security_toggle_spam")
      )
    );
  }

  if (page === "rooms") {
    addText(container,
      `## ${EMOJI.sala} Salas\n` +
      "As salas serão criadas manualmente pelo ADM no jogo. Depois, os dados poderão ser registrados no bot e enviados aos participantes autorizados."
    );
  }

  if (page === "tickets") {
    addText(container,
      `## ${EMOJI.comentarios} Tickets\n` +
      "Configure o canal e o cargo responsável pelo atendimento."
    );
  }

  if (page === "appearance") {
    addText(container,
      `## ${EMOJI.settings} Aparência\n` +
      `**Título:** ${config.appearance.title}\n` +
      `**Descrição:** ${config.appearance.description}`
    );

    container.addActionRowComponents(
      makeRow(
        makeButton("Editar aparência", "config_edit_appearance")
      )
    );
  }

  if (page === "black") {
    addText(container,
      `## ${EMOJI.warn} BLACK\n` +
      "Configure o canal de registros e utilize o sistema para registrar ocorrências que serão analisadas pela equipe."
    );
  }

  if (page === "logs") {
    addText(container,
      `## ${EMOJI.download} Logs\n` +
      `**Canal:** ${config.channels.logs ? `<#${config.channels.logs}>` : "Não definido"}`
    );
  }

  if (page !== "home") {
    container.addActionRowComponents(
      makeRow(
        makeButton("Voltar", "config_home", EMOJI.back)
      )
    );
  }

  return [container];
}

// ============================================================
// COMANDO /CONFIG
// ============================================================

const configCommand = new SlashCommandBuilder()
  .setName("config")
  .setDescription("Abre o painel de configuração do servidor")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  );

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  const commands = [configCommand.toJSON()];

  if (TEST_GUILD_ID) {
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, TEST_GUILD_ID),
      { body: commands }
    );

    console.log("Comando /config registrado no servidor de teste.");
  } else {
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );

    console.log("Comando /config registrado globalmente.");
  }
}
// ============================================================
// CONTROLE DE MENSAGENS E SEGURANÇA
// ============================================================

const messageHistory = new Map();

function isSecurityExempt(message, config) {
  if (!message.member) return false;

  if (message.author.id === OWNER_ID) return true;

  if (
    message.member.permissions.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    return true;
  }

  if (
    config.security.exemptChannels.includes(
      message.channel.id
    )
  ) {
    return true;
  }

  return config.security.exemptRoles.some(roleId =>
    message.member.roles.cache.has(roleId)
  );
}

async function sendLog(guild, content) {
  if (!guild) return;

  const config = getGuildConfig(guild.id);
  const channelId = config.channels.logs;

  if (!channelId) return;

  const channel = guild.channels.cache.get(channelId);
  if (!channel || !channel.isTextBased()) return;

  try {
    await channel.send({
      content: String(content).slice(0, 1900),
      allowedMentions: { parse: [] }
    });
  } catch (error) {
    console.error("Erro ao enviar log:", error.message);
  }
}

async function runSecurity(message, config) {
  if (isSecurityExempt(message, config)) return false;

  const security = config.security;
  const now = Date.now();
  const key = `${message.guild.id}:${message.author.id}`;

  let history = messageHistory.get(key) || [];

  history = history.filter(
    item => now - item.time < 15000
  );

  history.push({
    time: now,
    content: message.content
  });

  messageHistory.set(key, history);

  // ANTI-LINK
  if (
    security.antiLink &&
    /(https?:\/\/|www\.|discord\.gg\/)/i.test(message.content)
  ) {
    await message.delete().catch(() => null);

    await sendLog(
      message.guild,
      `${EMOJI.warn} Mensagem com link removida de ${message.author.tag}.`
    );

    return true;
  }

  // ANTI-FLOOD
  const recentFlood = history.filter(
    item => now - item.time <= security.floodWindowMs
  );

  if (
    security.antiFlood &&
    recentFlood.length > security.floodMax
  ) {
    await message.delete().catch(() => null);

    await sendLog(
      message.guild,
      `${EMOJI.warn} Possível flood detectado de ${message.author.tag}.`
    );

    return true;
  }

  // ANTI-SPAM
  const repeated = history.filter(
    item =>
      item.content.trim().toLowerCase() ===
      message.content.trim().toLowerCase()
  );

  if (
    security.antiSpam &&
    message.content.trim().length > 0 &&
    repeated.length >= security.spamMax
  ) {
    await message.delete().catch(() => null);

    await sendLog(
      message.guild,
      `${EMOJI.warn} Mensagens repetidas detectadas de ${message.author.tag}.`
    );

    return true;
  }

  return false;
}

// ============================================================
// SISTEMA DE SALAS MANUAIS
// ============================================================

async function createRoomRecord(message, type) {
  const config = getGuildConfig(message.guild.id);

  if (!isStaff(message.member, config)) {
    return message.reply(
      `${EMOJI.proibicao} Você não tem permissão para registrar salas.`
    );
  }

  const profile = getData("rooms").profiles[type];

  if (!profile) {
    return message.reply("Perfil de sala não encontrado.");
  }

  const room = {
    id: crypto.randomUUID(),
    guildId: message.guild.id,
    createdBy: message.author.id,
    type,
    profile: JSON.parse(JSON.stringify(profile)),
    roomId: null,
    password: null,
    status: "waiting",
    createdAt: new Date().toISOString()
  };

  getData("rooms").rooms.push(room);
  saveData("rooms");

  logEvent(
    message.guild.id,
    message.author.id,
    "ROOM_PROFILE_SELECTED",
    { roomId: room.id, type }
  );

  const container = makeContainer(
    `${EMOJI.sala} ${profile.name}`,
    "Perfil selecionado. A sala deve ser criada manualmente no jogo."
  );

  addSeparator(container);

  addText(container,
    `**Modo:** ${profile.mode}\n` +
    `**Mapa:** ${profile.map || "Mapa aberto"}\n` +
    `**ID interno:** \`${room.id}\`\n\n` +
    "Depois de criar a sala no jogo, utilize o painel para registrar os dados. Não envie a senha em um canal público."
  );

  return message.reply({
    components: [container],
    flags: MessageFlags.IsComponentsV2
  });
}

// ============================================================
// EVENTO: BOT PRONTO
// ============================================================

client.once("ready", async () => {
  console.log(`Bot conectado como ${client.user.tag}`);

  getData("data").createdAt ??= new Date().toISOString();
  saveData("data");

  try {
    await registerCommands();
  } catch (error) {
    console.error("Erro ao registrar comandos:", error);
  }

  console.log("ZYPhor Diários está online.");
});

// ============================================================
// EVENTOS DE ENTRADA E SAÍDA DE SERVIDORES
// ============================================================

client.on("guildCreate", async guild => {
  getGuildConfig(guild.id);

  getData("data").statistics.guildsJoined++;
  saveData("data");

  logEvent(guild.id, null, "BOT_JOINED_GUILD", {
    guildName: guild.name
  });
});

client.on("guildDelete", async guild => {
  getData("data").statistics.guildsLeft++;
  saveData("data");

  logEvent(guild.id, null, "BOT_LEFT_GUILD", {
    guildId: guild.id
  });
});

// ============================================================
// EVENTO: MENSAGENS
// ============================================================

client.on("messageCreate", async message => {
  try {
    if (!message.guild || message.author.bot) return;

    const config = getGuildConfig(message.guild.id);

    // Segurança
    const blocked = await runSecurity(message, config);
    if (blocked) return;

    const content = message.content.trim();
    const lower = content.toLowerCase();

    // Painel global
    if (lower === "!painel geral") {
      if (!isOwner(message.author.id)) {
        return message.reply(
          `${EMOJI.proibicao} Somente o proprietário global pode utilizar este painel.`
        );
      }

      return message.reply({
        components: ownerPanel(0),
        flags: MessageFlags.IsComponentsV2
      });
    }

    // Manutenção global
    if (lower === "!manutencao") {
      if (!isOwner(message.author.id)) return;

      const data = getData("data");
      data.maintenance = !data.maintenance;

      saveData("data");

      logEvent(
        null,
        message.author.id,
        "MAINTENANCE_CHANGED",
        { enabled: data.maintenance }
      );

      return message.reply(
        `Manutenção ${data.maintenance ? "ativada" : "desativada"}.`
      );
    }

    // Criar KEY
    if (lower.startsWith("!criarkey")) {
      if (!isOwner(message.author.id)) {
        return message.reply(
          `${EMOJI.proibicao} Você não pode criar KEYs.`
        );
      }

      const args = content.split(/\s+/);
      const buyerId = args[1]?.replace(/[<@!>]/g, "");
      const duration = Number(args[2]) || 30;

      if (!/^\d{17,20}$/.test(buyerId || "")) {
        return message.reply(
          "Uso: `!criarkey ID_DO_COMPRADOR 30`"
        );
      }

      const key = createKey(buyerId, duration);

      return message.reply({
        content:
          `KEY criada para <@${buyerId}>.\n` +
          `Código: \`${key.code}\`\n` +
          `Duração: ${key.durationDays} dias a partir da ativação.`,
        allowedMentions: { users: [buyerId] }
      });
    }

    // Listar KEYs
    if (lower === "!listarkeys") {
      if (!isOwner(message.author.id)) return;

      const keys = getData("keys").keys;

      if (!keys.length) {
        return message.reply("Nenhuma KEY cadastrada.");
      }

      const lines = keys.slice(-20).map(key =>
        `• \`${key.code}\` — <@${key.buyerId}> — ${key.status}`
      );

      return message.reply({
        content: `**KEYs cadastradas:**\n${lines.join("\n")}`,
        allowedMentions: { parse: [] }
      });
    }

    // Consultar KEY
    if (lower.startsWith("!statuskey")) {
      if (!isOwner(message.author.id)) return;

      const code = content.split(/\s+/)[1];
      const key = findKey(code);

      if (!key) {
        return message.reply("KEY não encontrada.");
      }

      return message.reply(
        `**KEY:** \`${key.code}\`\n` +
        `**Comprador:** <@${key.buyerId}>\n` +
        `**Servidor:** ${key.guildId || "Não ativada"}\n` +
        `**Status:** ${key.status}\n` +
        `**Expira:** ${key.expiresAt || "Ainda não ativada"}`
      );
    }

    // Revogar KEY
    if (lower.startsWith("!revogarkey")) {
      if (!isOwner(message.author.id)) return;

      const args = content.split(/\s+/);
      const key = findKey(args[1]);

      if (!key) {
        return message.reply("KEY não encontrada.");
      }

      const reason = args.slice(2).join(" ") || "Revogada pelo proprietário.";

      revokeKey(key, reason);

      return message.reply(
        `${EMOJI.check} KEY revogada com sucesso.`
      );
    }

    // Renovar KEY
    if (lower.startsWith("!renovarkey")) {
      if (!isOwner(message.author.id)) return;

      const args = content.split(/\s+/);
      const key = findKey(args[1]);
      const days = Number(args[2]) || 30;

      if (!key || !renewKey(key, days)) {
        return message.reply(
          "Não foi possível renovar. Confira a KEY e o status."
        );
      }

      return message.reply(
        `${EMOJI.check} KEY renovada por mais ${days} dias.`
      );
    }

    // Ativar KEY no servidor
    if (lower.startsWith("!usar key")) {
      const code = content.split(/\s+/)[2];
      const key = findKey(code);

      if (!key) {
        return message.reply("KEY não encontrada.");
      }

      if (key.buyerId !== message.author.id) {
        return message.reply(
          `${EMOJI.proibicao} Esta KEY pertence a outro usuário.`
        );
      }

      const result = activateKey(key, message.guild.id);

      return message.reply(
        result.success
          ? `${EMOJI.check} ${result.message}`
          : `${EMOJI.cross} ${result.message}`
      );
    }

    // Comandos de perfil de sala
    if (lower === "!sala ap") {
      return createRoomRecord(message, "ap");
    }

    if (lower === "!sala1") {
      return createRoomRecord(message, "solo");
    }

    if (lower === "!sala2") {
      return createRoomRecord(message, "duo");
    }

    // Painel de inscrições
    if (lower === "!inscricoes") {
      if (!isStaff(message.member, config)) {
        return message.reply(
          `${EMOJI.proibicao} Apenas a equipe pode publicar o painel.`
        );
      }

      const container = makeContainer(
        "Inscrições • ZYPhor Diários",
        "Escolha uma modalidade para consultar as opções disponíveis."
      );

      addSeparator(container);

      addText(container,
        config.modalities.map((item, index) =>
          `${index + 1}. **${item}**`
        ).join("\n")
      );

      const menu = new StringSelectMenuBuilder()
        .setCustomId("registration_modality")
        .setPlaceholder("Escolha sua modalidade")
        .addOptions(
          config.modalities.slice(0, 25).map((item, index) => ({
            label: item.slice(0, 100),
            value: `mod_${index}`
          }))
        );

      container.addActionRowComponents(
        new ActionRowBuilder().addComponents(menu)
      );

      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    }

  } catch (error) {
    console.error("Erro no evento messageCreate:", error);

    if (message.channel?.isTextBased()) {
      await message.reply(
        "Ocorreu um erro ao executar esse comando."
      ).catch(() => null);
    }
  }
});

// ============================================================
// INTERAÇÕES DE SLASH COMMAND
// ============================================================

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "config") {
      if (!interaction.guild) {
        return interaction.reply({
          content: "Use este comando dentro de um servidor.",
          flags: MessageFlags.Ephemeral
        });
      }

      const config = getGuildConfig(interaction.guild.id);

      if (!isGuildAdmin(interaction.member, config)) {
        return interaction.reply({
          content: "Você não tem permissão para abrir a configuração.",
          flags: MessageFlags.Ephemeral
        });
      }

      return interaction.reply(
        ephemeralPayload(configPanel(interaction.guild.id, "home"))
      );
    }
  } catch (error) {
    console.error("Erro no comando slash:", error);

    const payload = {
      content: "Não foi possível abrir esse painel.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(() => null);
    } else {
      await interaction.reply(payload).catch(() => null);
    }
  }
});
// ============================================================
// INTERAÇÕES: BOTÕES, MENUS E FORMULÁRIOS
// ============================================================

client.on("interactionCreate", async interaction => {
  try {
    // --------------------------------------------------------
    // BOTÕES
    // --------------------------------------------------------

    if (interaction.isButton()) {
      const id = interaction.customId;

      // Navegação do painel global
      if (id === "owner_prev" || id === "owner_next") {
        if (!isOwner(interaction.user.id)) {
          return interaction.reply({
            content: "Você não tem permissão para isso.",
            flags: MessageFlags.Ephemeral
          });
        }

        const current = Number(
          interaction.message.components?.[0]?.components?.[0]?.content
            ?.match(/Página (\d+)/)?.[1] || 1
        );

        // A navegação utiliza a página atual guardada no botão.
        const pageMatch = interaction.message.content?.match(/page=(\d)/);
        let page = pageMatch ? Number(pageMatch[1]) : 0;

        page = id === "owner_next"
          ? (page + 1) % 4
          : (page + 3) % 4;

        return interaction.update({
          components: ownerPanel(page),
          flags: MessageFlags.IsComponentsV2
        });
      }

      if (id === "owner_page_info") {
        return interaction.reply({
          content: "Use as setas para navegar pelo painel.",
          flags: MessageFlags.Ephemeral
        });
      }

      if (id === "owner_toggle_maintenance") {
        if (!isOwner(interaction.user.id)) {
          return interaction.reply({
            content: "Apenas o proprietário pode alterar isso.",
            flags: MessageFlags.Ephemeral
          });
        }

        const data = getData("data");
        data.maintenance = !data.maintenance;
        saveData("data");

        logEvent(null, interaction.user.id, "MAINTENANCE_CHANGED", {
          enabled: data.maintenance
        });

        return interaction.update({
          components: ownerPanel(3),
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Voltar à página inicial da configuração
      if (id === "config_home") {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        return interaction.update({
          components: configPanel(interaction.guildId, "home"),
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Alternar inscrições
      if (id === "config_toggle_registrations") {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        config.registrationsOpen = !config.registrationsOpen;
        saveData("guilds");

        return interaction.update({
          components: configPanel(interaction.guildId, "diaries"),
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Alternar proteções
      const securityButtons = {
        security_toggle_link: "antiLink",
        security_toggle_flood: "antiFlood",
        security_toggle_spam: "antiSpam"
      };

      if (securityButtons[id]) {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const setting = securityButtons[id];

        config.security[setting] = !config.security[setting];
        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "SECURITY_SETTING_CHANGED",
          {
            setting,
            enabled: config.security[setting]
          }
        );

        return interaction.update({
          components: configPanel(interaction.guildId, "security"),
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Abrir formulário de modalidade
      if (id === "config_add_modality") {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const modal = new ModalBuilder()
          .setCustomId("modal_add_modality")
          .setTitle("Adicionar modalidade");

        const input = new TextInputBuilder()
          .setCustomId("modality_name")
          .setLabel("Nome da modalidade")
          .setPlaceholder("Exemplo: 2x2")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(50);

        modal.addComponents(
          new ActionRowBuilder().addComponents(input)
        );

        return interaction.showModal(modal);
      }

      // Abrir formulário de horário
      if (id === "config_add_schedule") {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const modal = new ModalBuilder()
          .setCustomId("modal_add_schedule")
          .setTitle("Adicionar horário");

        const name = new TextInputBuilder()
          .setCustomId("schedule_name")
          .setLabel("Nome ou modalidade")
          .setPlaceholder("Exemplo: 2x2")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(50);

        const time = new TextInputBuilder()
          .setCustomId("schedule_time")
          .setLabel("Horário")
          .setPlaceholder("Exemplo: 19:30")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(20);

        const slots = new TextInputBuilder()
          .setCustomId("schedule_slots")
          .setLabel("Quantidade de vagas")
          .setPlaceholder("Exemplo: 10")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(3);

        modal.addComponents(
          new ActionRowBuilder().addComponents(name),
          new ActionRowBuilder().addComponents(time),
          new ActionRowBuilder().addComponents(slots)
        );

        return interaction.showModal(modal);
      }

      // Editar aparência
      if (id === "config_edit_appearance") {
        const config = getGuildConfig(interaction.guildId);

        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const modal = new ModalBuilder()
          .setCustomId("modal_edit_appearance")
          .setTitle("Editar aparência");

        const title = new TextInputBuilder()
          .setCustomId("appearance_title")
          .setLabel("Título")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(100)
          .setValue(config.appearance.title);

        const description = new TextInputBuilder()
          .setCustomId("appearance_description")
          .setLabel("Descrição")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(1000)
          .setValue(config.appearance.description);

        modal.addComponents(
          new ActionRowBuilder().addComponents(title),
          new ActionRowBuilder().addComponents(description)
        );

        return interaction.showModal(modal);
      }

      // Aprovar inscrição
      if (id.startsWith("registration_approve:")) {
        const registrationId = id.split(":")[1];
        const registration = getData("players").registrations.find(
          item => item.id === registrationId
        );

        if (!registration) {
          return interaction.reply({
            content: "Inscrição não encontrada.",
            flags: MessageFlags.Ephemeral
          });
        }

        const config = getGuildConfig(interaction.guildId);

        if (!isStaff(interaction.member, config)) {
          return interaction.reply({
            content: "Apenas a equipe pode aprovar inscrições.",
            flags: MessageFlags.Ephemeral
          });
        }

        if (registration.status !== "pending") {
          return interaction.reply({
            content: "Essa inscrição já foi analisada.",
            flags: MessageFlags.Ephemeral
          });
        }

        registration.status = "approved";
        registration.reviewedBy = interaction.user.id;
        registration.reviewedAt = new Date().toISOString();

        saveData("players");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "REGISTRATION_APPROVED",
          { registrationId }
        );

        await interaction.update({
          content: `${EMOJI.check} Inscrição aprovada por ${interaction.user}.`,
          components: [],
          allowedMentions: { users: [interaction.user.id] }
        });

        const applicant = await client.users.fetch(
          registration.userId
        ).catch(() => null);

        if (applicant) {
          await applicant.send(
            `Sua inscrição no servidor **${interaction.guild.name}** foi aprovada.`
          ).catch(() => null);
        }

        return;
      }

      // Rejeitar inscrição
      if (id.startsWith("registration_reject:")) {
        const registrationId = id.split(":")[1];
        const registration = getData("players").registrations.find(
          item => item.id === registrationId
        );

        if (!registration) {
          return interaction.reply({
            content: "Inscrição não encontrada.",
            flags: MessageFlags.Ephemeral
          });
        }

        const config = getGuildConfig(interaction.guildId);

        if (!isStaff(interaction.member, config)) {
          return interaction.reply({
            content: "Apenas a equipe pode rejeitar inscrições.",
            flags: MessageFlags.Ephemeral
          });
        }

        if (registration.status !== "pending") {
          return interaction.reply({
            content: "Essa inscrição já foi analisada.",
            flags: MessageFlags.Ephemeral
          });
        }

        registration.status = "rejected";
        registration.reviewedBy = interaction.user.id;
        registration.reviewedAt = new Date().toISOString();

        saveData("players");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "REGISTRATION_REJECTED",
          { registrationId }
        );

        await interaction.update({
          content: `${EMOJI.cross} Inscrição rejeitada pela equipe.`,
          components: []
        });

        const applicant = await client.users.fetch(
          registration.userId
        ).catch(() => null);

        if (applicant) {
          await applicant.send(
            `Sua inscrição no servidor **${interaction.guild.name}** não foi aprovada.`
          ).catch(() => null);
        }

        return;
      }
    }

    // --------------------------------------------------------
    // MENUS DE SELEÇÃO
    // --------------------------------------------------------

    if (interaction.isStringSelectMenu()) {
      const id = interaction.customId;
      const config = getGuildConfig(interaction.guildId);

      // Abrir categoria da configuração
      if (id === "config_section") {
        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        return interaction.update({
          components: configPanel(
            interaction.guildId,
            interaction.values[0]
          ),
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Selecionar cargo para configurar
      if (id === "config_role_select") {
        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const roleType = interaction.values[0];

        const roles = [...interaction.guild.roles.cache.values()]
          .filter(role => role.id !== interaction.guild.id)
          .slice(0, 25);

        if (!roles.length) {
          return interaction.reply({
            content: "Não encontrei cargos disponíveis.",
            flags: MessageFlags.Ephemeral
          });
        }

        const menu = new StringSelectMenuBuilder()
          .setCustomId(`config_set_role:${roleType}`)
          .setPlaceholder("Escolha o cargo")
          .addOptions(
            roles.map(role => ({
              label: role.name.slice(0, 100),
              value: role.id
            }))
          );

        return interaction.reply({
          content: "Selecione o cargo que deseja utilizar:",
          components: [
            new ActionRowBuilder().addComponents(menu)
          ],
          flags: MessageFlags.Ephemeral
        });
      }

      if (id.startsWith("config_set_role:")) {
        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const roleType = id.split(":")[1];
        const roleId = interaction.values[0];

        if (!["admin", "staff", "support"].includes(roleType)) {
          return interaction.reply({
            content: "Tipo de cargo inválido.",
            flags: MessageFlags.Ephemeral
          });
        }

        config.roles[roleType] = roleId;
        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "ROLE_CONFIGURED",
          { roleType, roleId }
        );

        return interaction.update({
          content: `${EMOJI.check} Cargo configurado: <@&${roleId}>`,
          components: [],
          allowedMentions: { parse: [] }
        });
      }

      // Selecionar canal para configurar
      if (id === "config_channel_select") {
        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const channelType = interaction.values[0];

        const channels = [...interaction.guild.channels.cache.values()]
          .filter(channel => channel.isTextBased())
          .slice(0, 25);

        if (!channels.length) {
          return interaction.reply({
            content: "Não encontrei canais disponíveis.",
            flags: MessageFlags.Ephemeral
          });
        }

        const menu = new StringSelectMenuBuilder()
          .setCustomId(`config_set_channel:${channelType}`)
          .setPlaceholder("Escolha o canal")
          .addOptions(
            channels.map(channel => ({
              label: `# ${channel.name}`.slice(0, 100),
              value: channel.id
            }))
          );

        return interaction.reply({
          content: "Selecione o canal:",
          components: [
            new ActionRowBuilder().addComponents(menu)
          ],
          flags: MessageFlags.Ephemeral
        });
      }

      if (id.startsWith("config_set_channel:")) {
        if (!isGuildAdmin(interaction.member, config)) {
          return interaction.reply({
            content: "Você não tem permissão.",
            flags: MessageFlags.Ephemeral
          });
        }

        const channelType = id.split(":")[1];
        const channelId = interaction.values[0];

        if (!Object.hasOwn(config.channels, channelType)) {
          return interaction.reply({
            content: "Tipo de canal inválido.",
            flags: MessageFlags.Ephemeral
          });
        }

        config.channels[channelType] = channelId;
        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "CHANNEL_CONFIGURED",
          { channelType, channelId }
        );

        return interaction.update({
          content: `${EMOJI.check} Canal configurado: <#${channelId}>`,
          components: []
        });
      }

      // Escolher modalidade para inscrição
      if (id === "registration_modality") {
        if (!config.registrationsOpen) {
          return interaction.reply({
            content: "As inscrições estão fechadas neste momento.",
            flags: MessageFlags.Ephemeral
          });
        }

        const index = Number(
          interaction.values[0].replace("mod_", "")
        );

        const modality = config.modalities[index];

        if (!modality) {
          return interaction.reply({
            content: "Modalidade inválida.",
            flags: MessageFlags.Ephemeral
          });
        }

        const channel = interaction.channel;

        if (!channel || !channel.threads) {
          return interaction.reply({
            content: "Este canal não permite criar tópicos.",
            flags: MessageFlags.Ephemeral
          });
        }

        const existing = getData("players").registrations.find(
          item =>
            item.guildId === interaction.guildId &&
            item.userId === interaction.user.id &&
            item.status === "pending"
        );

        if (existing) {
          return interaction.reply({
            content: "Você já possui uma inscrição aguardando análise.",
            flags: MessageFlags.Ephemeral
          });
        }

        await interaction.deferReply({
          flags: MessageFlags.Ephemeral
        });

        const thread = await channel.threads.create({
          name: `inscricao-${interaction.user.username}`.slice(0, 100),
          type: 12,
          invitable: false,
          autoArchiveDuration: 1440,
          reason: "Inscrição privada do ZYPhor Diários"
        });

        await thread.members.add(interaction.user.id);

        const staffRoleId = config.roles.admin || config.roles.staff;

        if (staffRoleId) {
          const staffRole = interaction.guild.roles.cache.get(staffRoleId);

          if (staffRole) {
            const staffMembers = staffRole.members;

            for (const member of staffMembers.values()) {
              await thread.members.add(member.id).catch(() => null);
            }
          }
        }

        const registration = {
          id: crypto.randomUUID(),
          guildId: interaction.guildId,
          userId: interaction.user.id,
          modality,
          threadId: thread.id,
          status: "pending",
          createdAt: new Date().toISOString(),
          reviewedBy: null,
          reviewedAt: null
        };

        getData("players").registrations.push(registration);
        saveData("players");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "REGISTRATION_CREATED",
          {
            registrationId: registration.id,
            modality
          }
        );

        const container = makeContainer(
          "Nova inscrição",
          "A equipe poderá conversar com o participante neste tópico privado."
        );

        addSeparator(container);

        addText(container,
          `**Participante:** <@${interaction.user.id}>\n` +
          `**Modalidade:** ${modality}\n` +
          `**Estado:** Aguardando análise`
        );

        container.addActionRowComponents(
          makeRow(
            makeButton(
              "Aprovar",
              `registration_approve:${registration.id}`,
              EMOJI.aceitar
            ),
            makeButton(
              "Rejeitar",
              `registration_reject:${registration.id}`,
              EMOJI.cross
            )
          )
        );

        await thread.send({
          components: [container],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { users: [interaction.user.id] }
        });

        return interaction.editReply({
          content: `Sua inscrição foi criada: <#${thread.id}>`
        });
      }
    }

    // --------------------------------------------------------
    // FORMULÁRIOS
    // --------------------------------------------------------

    if (interaction.isModalSubmit()) {
      const id = interaction.customId;
      const config = getGuildConfig(interaction.guildId);

      if (!isGuildAdmin(interaction.member, config)) {
        return interaction.reply({
          content: "Você não tem permissão.",
          flags: MessageFlags.Ephemeral
        });
      }

      if (id === "modal_add_modality") {
        const name = interaction.fields
          .getTextInputValue("modality_name")
          .trim();

        if (!name) {
          return interaction.reply({
            content: "Informe um nome válido.",
            flags: MessageFlags.Ephemeral
          });
        }

        if (config.modalities.length >= 25) {
          return interaction.reply({
            content: "Limite de 25 modalidades atingido.",
            flags: MessageFlags.Ephemeral
          });
        }

        if (
          config.modalities.some(
            item => item.toLowerCase() === name.toLowerCase()
          )
        ) {
          return interaction.reply({
            content: "Essa modalidade já existe.",
            flags: MessageFlags.Ephemeral
          });
        }

        config.modalities.push(name);
        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "MODALITY_CREATED",
          { name }
        );

        return interaction.reply({
          content: `${EMOJI.check} Modalidade **${name}** adicionada.`,
          flags: MessageFlags.Ephemeral
        });
      }

      if (id === "modal_add_schedule") {
        const name = interaction.fields
          .getTextInputValue("schedule_name")
          .trim();

        const time = interaction.fields
          .getTextInputValue("schedule_time")
          .trim();

        const slots = Number(
          interaction.fields.getTextInputValue("schedule_slots")
        );

        if (
          !/^\d{1,2}:\d{2}$/.test(time) ||
          !Number.isInteger(slots) ||
          slots < 1 ||
          slots > 100
        ) {
          return interaction.reply({
            content: "Confira o horário e a quantidade de vagas.",
            flags: MessageFlags.Ephemeral
          });
        }

        config.schedules.push({
          id: crypto.randomUUID(),
          name,
          time,
          slots,
          occupied: 0,
          status: "open",
          createdAt: new Date().toISOString()
        });

        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "SCHEDULE_CREATED",
          { name, time, slots }
        );

        return interaction.reply({
          content: `${EMOJI.check} Horário **${time}** cadastrado com ${slots} vagas.`,
          flags: MessageFlags.Ephemeral
        });
      }

      if (id === "modal_edit_appearance") {
        config.appearance.title = interaction.fields
          .getTextInputValue("appearance_title")
          .trim();

        config.appearance.description = interaction.fields
          .getTextInputValue("appearance_description")
          .trim();

        saveData("guilds");

        logEvent(
          interaction.guildId,
          interaction.user.id,
          "APPEARANCE_UPDATED"
        );

        return interaction.reply({
          content: `${EMOJI.check} Aparência atualizada.`,
          flags: MessageFlags.Ephemeral
        });
      }
    }

  } catch (error) {
    console.error("Erro ao processar interação:", error);

    const payload = {
      content: "Ocorreu um erro ao processar essa interação.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(() => null);
    } else {
      await interaction.reply(payload).catch(() => null);
    }
  }
});

// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function startBot() {
  try {
    ensureFiles();

    console.log("Arquivos JSON carregados.");

    await client.login(TOKEN);
  } catch (error) {
    console.error("Não foi possível iniciar o bot:", error);
    process.exit(1);
  }
}

process.on("unhandledRejection", error => {
  console.error("Erro assíncrono não tratado:", error);
});

process.on("uncaughtException", error => {
  console.error("Erro não tratado:", error);
});

startBot();
