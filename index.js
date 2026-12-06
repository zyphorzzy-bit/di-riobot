// ======================================================
// ZYPHOR DIÁRIOS — INDEX.JS
// PARTE 1/4 — BASE, CONFIGURAÇÕES E ARMAZENAMENTO
// ======================================================

const {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const fs = require("fs");
const path = require("path");

// ======================================================
// CONFIGURAÇÕES PRINCIPAIS
// ======================================================

const TOKEN = process.env.DISCORD_TOKEN;

const PREFIX = "!";
const OWNER_ID = "1533306874513068093";

const BOT_NAME = "ZYPhor Diários";
const BOT_VERSION = "2.0.0";

const COLORS = {
  black: 0x111111,
  dark: 0x202020,
  gray: 0x808080,
  white: 0xffffff,
  red: 0xc0392b,
  green: 0x27ae60,
  orange: 0xe67e22
};

// ======================================================
// EMOJIS PERSONALIZADOS
// ======================================================

const EMOJIS = {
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
  role: "<:role:1578850823553810645>",
  sair: "<:sair:1578850825516748921>",
  sala: "<:sala:1578273040595292323>",
  settings: "<:settings:1578850827571831835>",
  trash: "<:trash:1578850805723955292>",
  warn: "<:warn:1578850807078723626>"
};

// ======================================================
// CLIENT DO DISCORD
// ======================================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
    Partials.GuildMember
  ]
});

// ======================================================
// ARQUIVOS JSON
// Todos ficam na raiz do projeto.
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

// ======================================================
// LEITURA E GRAVAÇÃO SEGURA
// ======================================================

function ensureFile(fileName, fallback = {}) {
  const filePath = path.join(__dirname, fileName);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(
      filePath,
      JSON.stringify(fallback, null, 2)
    );
  }
}

function readJSON(fileName, fallback = {}) {
  ensureFile(fileName, fallback);

  try {
    const content = fs.readFileSync(
      path.join(__dirname, fileName),
      "utf8"
    );

    return JSON.parse(content);
  } catch (error) {
    console.error(`Erro lendo ${fileName}:`, error);

    return structuredClone(fallback);
  }
}

function writeJSON(fileName, data) {
  const filePath = path.join(__dirname, fileName);
  const temporaryPath = `${filePath}.tmp`;

  try {
    fs.writeFileSync(
      temporaryPath,
      JSON.stringify(data, null, 2)
    );

    fs.renameSync(temporaryPath, filePath);

    return true;
  } catch (error) {
    console.error(`Erro salvando ${fileName}:`, error);

    if (fs.existsSync(temporaryPath)) {
      fs.unlinkSync(temporaryPath);
    }

    return false;
  }
}

// ======================================================
// DADOS PADRÃO
// ======================================================

const DEFAULT_DATA = {
  version: 2,
  ownerId: OWNER_ID,
  maintenance: false,
  createdAt: null,
  botStatus: "online",

  statistics: {
    keysCreated: 0,
    keysRevoked: 0,
    transfers: 0,
    guildsJoined: 0,
    guildsLeft: 0,
    registrations: 0,
    matches: 0
  }
};

const DEFAULT_KEYS = {
  keys: []
};

const DEFAULT_GUILDS = {
  guilds: {}
};

const DEFAULT_MATCHES = {
  matches: [],
  diaries: [],
  registrations: [],
  brackets: []
};

const DEFAULT_ROOMS = {
  rooms: [],

  profiles: {
    ap: {
      name: "AP",
      mode: "4x4",
      map: "Bermuda",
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
      map: "Mapa Aberto",
      allWeapons: true,
      spectators: 0
    },

    duo: {
      name: "Mapa Aberto Duo",
      mode: "Duo",
      map: "Mapa Aberto",
      allWeapons: true,
      spectators: 0
    }
  }
};

const DEFAULT_PLAYERS = {
  players: [],
  registrations: []
};

const DEFAULT_BLACKLIST = {
  records: []
};

const DEFAULT_LOGS = {
  entries: []
};

// ======================================================
// INICIALIZAÇÃO DOS ARQUIVOS
// ======================================================

ensureFile(FILES.data, DEFAULT_DATA);
ensureFile(FILES.keys, DEFAULT_KEYS);
ensureFile(FILES.guilds, DEFAULT_GUILDS);
ensureFile(FILES.matches, DEFAULT_MATCHES);
ensureFile(FILES.rooms, DEFAULT_ROOMS);
ensureFile(FILES.players, DEFAULT_PLAYERS);
ensureFile(FILES.blacklist, DEFAULT_BLACKLIST);
ensureFile(FILES.logs, DEFAULT_LOGS);

// ======================================================
// ACESSO AOS DADOS
// ======================================================

function getData() {
  return readJSON(FILES.data, DEFAULT_DATA);
}

function saveData(data) {
  return writeJSON(FILES.data, data);
}

function getKeys() {
  return readJSON(FILES.keys, DEFAULT_KEYS);
}

function saveKeys(data) {
  return writeJSON(FILES.keys, data);
}

function getGuilds() {
  return readJSON(FILES.guilds, DEFAULT_GUILDS);
}

function saveGuilds(data) {
  return writeJSON(FILES.guilds, data);
}

function getMatches() {
  return readJSON(FILES.matches, DEFAULT_MATCHES);
}

function saveMatches(data) {
  return writeJSON(FILES.matches, data);
}

function getRooms() {
  return readJSON(FILES.rooms, DEFAULT_ROOMS);
}

function saveRooms(data) {
  return writeJSON(FILES.rooms, data);
}

function getPlayers() {
  return readJSON(FILES.players, DEFAULT_PLAYERS);
}

function savePlayers(data) {
  return writeJSON(FILES.players, data);
}

function getBlacklist() {
  return readJSON(FILES.blacklist, DEFAULT_BLACKLIST);
}

function saveBlacklist(data) {
  return writeJSON(FILES.blacklist, data);
}

function getLogs() {
  return readJSON(FILES.logs, DEFAULT_LOGS);
}

function saveLogs(data) {
  return writeJSON(FILES.logs, data);
}

// ======================================================
// UTILITÁRIOS
// ======================================================

function createId(prefix = "ZYP") {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
}

function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo"
  }).format(date);
}

function isOwner(userId) {
  return userId === OWNER_ID;
}

function isAdministrator(member) {
  return member?.permissions?.has(
    PermissionFlagsBits.Administrator
  );
}

function createEmbed(title, description, color = COLORS.black) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: `${BOT_NAME} • ${BOT_VERSION}`
    })
    .setTimestamp();
}

async function replyPrivate(interaction, content) {
  const options = {
    content,
    flags: MessageFlags.Ephemeral
  };

  if (interaction.deferred || interaction.replied) {
    return interaction.followUp(options);
  }

  return interaction.reply(options);
}

// ======================================================
// LOGS INTERNOS
// ======================================================

function addLog(type, description, guildId = null, userId = null) {
  const logs = getLogs();

  logs.entries.push({
    id: createId("LOG"),
    type,
    description,
    guildId,
    userId,
    date: new Date().toISOString()
  });

  if (logs.entries.length > 5000) {
    logs.entries = logs.entries.slice(-5000);
  }

  saveLogs(logs);
}

// ======================================================
// CONFIGURAÇÃO PADRÃO DOS SERVIDORES
// ======================================================

function createDefaultGuildConfig(guildId) {
  return {
    guildId,

    settings: {
      name: null,
      description: null,
      image: null,
      accentColor: COLORS.black
    },

    channels: {
      panel: null,
      registrations: null,
      rooms: null,
      logs: null,
      blacklist: null,
      tickets: null,
      telagem: null
    },

    roles: {
      admin: [],
      staff: [],
      support: [],
      telagem: []
    },

    security: {
      antiLink: true,
      antiFlood: true,
      antiSpam: true,
      exemptRoles: [],
      exemptChannels: [],
      action: "delete"
    },

    diaries: [],
    schedules: [],
    tickets: {
      categories: [],
      open: []
    },

    telagem: {
      active: true,
      maxPerStaff: 2
    },

    appearance: {
      title: "ZYPhor Diários",
      description: "Escolha seu diário e horário.",
      image: null
    },

    createdAt: new Date().toISOString()
  };
}

function getGuildConfig(guildId) {
  const database = getGuilds();

  if (!database.guilds[guildId]) {
    database.guilds[guildId] =
      createDefaultGuildConfig(guildId);

    saveGuilds(database);
  }

  return database.guilds[guildId];
}

function updateGuildConfig(guildId, callback) {
  const database = getGuilds();

  if (!database.guilds[guildId]) {
    database.guilds[guildId] =
      createDefaultGuildConfig(guildId);
  }

  callback(database.guilds[guildId]);

  saveGuilds(database);

  return database.guilds[guildId];
}

// ======================================================
// CONTROLE DE ACESSO AOS PAINÉIS
// ======================================================

function canUseGlobalPanel(userId) {
  return userId === OWNER_ID;
}

function canManageGuild(member, guildId) {
  if (!member || !guildId) return false;

  const config = getGuildConfig(guildId);

  if (member.id === OWNER_ID) return true;

  if (isAdministrator(member)) return true;

  return config.roles.admin.includes(member.id);
}

function canManageDiary(member, guildId) {
  if (!member || !guildId) return false;

  const config = getGuildConfig(guildId);

  if (canManageGuild(member, guildId)) return true;

  return config.roles.staff.some(roleId =>
    member.roles.cache.has(roleId)
  );
}

// ======================================================
// CONTROLE DE INSCRIÇÕES
// ======================================================

const registrationLocks = new Set();

function acquireRegistrationLock(key) {
  if (registrationLocks.has(key)) {
    return false;
  }

  registrationLocks.add(key);
  return true;
}

function releaseRegistrationLock(key) {
  registrationLocks.delete(key);
}

function findRegistration(guildId, userId, diaryId) {
  const database = getMatches();

  return database.registrations.find(registration =>
    registration.guildId === guildId &&
    registration.userId === userId &&
    registration.diaryId === diaryId &&
    ["pending", "approved"].includes(registration.status)
  ) || null;
}

// ======================================================
// FIM DA PARTE 1
// A PARTE 2 CONTINUA NESTE MESMO ARQUIVO.
// NÃO APAGUE NADA DESTA PARTE.
// ======================================================// ======================================================
// PARTE 2/4 — SISTEMA DE KEYS E PAINEL GLOBAL
// ======================================================

// ======================================================
// SISTEMA DE KEYS
// ======================================================

function generateKeyCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function segment() {
    let result = "";

    for (let i = 0; i < 4; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }

    return result;
  }

  return `ZYPH-${segment()}-${segment()}-${segment()}`;
}

function findKey(code) {
  const database = getKeys();

  return database.keys.find(key =>
    key.code === code
  ) || null;
}

function generateKey({
  buyerId,
  durationDays = 30,
  note = "",
  invite = ""
}) {
  if (!buyerId || !/^\d{17,20}$/.test(buyerId)) {
    throw new Error("ID do comprador inválido.");
  }

  if (!Number.isInteger(durationDays) ||
      durationDays < 1 ||
      durationDays > 3650) {
    throw new Error("Duração inválida.");
  }

  const database = getKeys();

  let code = generateKeyCode();

  while (database.keys.some(key => key.code === code)) {
    code = generateKeyCode();
  }

  const key = {
    id: createId("KEY"),
    code,
    buyerId,
    guildId: null,
    durationDays,
    createdAt: new Date().toISOString(),
    activatedAt: null,
    expiresAt: null,
    status: "available",
    note,
    invite,
    transferHistory: [],
    revokedAt: null,
    revokeReason: null
  };

  database.keys.push(key);
  saveKeys(database);

  const data = getData();

  data.statistics.keysCreated++;
  saveData(data);

  addLog(
    "KEY_CREATED",
    `KEY ${code} criada para ${buyerId}`,
    null,
    OWNER_ID
  );

  return key;
}

// ======================================================
// ATIVAÇÃO DE KEY
// ======================================================

function activateLicense(code, guildId, userId) {
  const database = getKeys();

  const key = database.keys.find(item =>
    item.code === code
  );

  if (!key) {
    return {
      success: false,
      message: "Essa KEY não existe."
    };
  }

  if (key.buyerId !== userId) {
    return {
      success: false,
      message: "Essa KEY pertence a outro comprador."
    };
  }

  if (key.status === "revoked") {
    return {
      success: false,
      message: "Essa KEY foi revogada."
    };
  }

  if (
    key.status === "active" &&
    key.guildId !== guildId
  ) {
    return {
      success: false,
      transferRequired: true,
      message: "Essa KEY já está vinculada a outro servidor."
    };
  }

  if (key.status === "active") {
    const expires = new Date(key.expiresAt);

    if (expires.getTime() <= Date.now()) {
      key.status = "expired";
      saveKeys(database);

      return {
        success: false,
        message: "Sua KEY expirou. Solicite uma renovação."
      };
    }

    return {
      success: true,
      alreadyActive: true,
      key
    };
  }

  if (key.status !== "available") {
    return {
      success: false,
      message: "Essa KEY não está disponível."
    };
  }

  const activatedAt = new Date();
  const expiresAt = new Date(
    activatedAt.getTime() +
    key.durationDays * 86400000
  );

  key.guildId = guildId;
  key.activatedAt = activatedAt.toISOString();
  key.expiresAt = expiresAt.toISOString();
  key.status = "active";

  saveKeys(database);

  addLog(
    "KEY_ACTIVATED",
    `KEY ${code} ativada no servidor ${guildId}`,
    guildId,
    userId
  );

  return {
    success: true,
    key
  };
}

// ======================================================
// RENOVAÇÃO DE KEY
// ======================================================

function renewKey(code, additionalDays) {
  const database = getKeys();

  const key = database.keys.find(item =>
    item.code === code
  );

  if (!key) {
    throw new Error("KEY não encontrada.");
  }

  if (key.status === "revoked") {
    throw new Error("Não é possível renovar uma KEY revogada.");
  }

  if (!Number.isInteger(additionalDays) ||
      additionalDays < 1 ||
      additionalDays > 3650) {
    throw new Error("Quantidade de dias inválida.");
  }

  const now = Date.now();

  const currentExpiration = key.expiresAt
    ? new Date(key.expiresAt).getTime()
    : now;

  const base = Math.max(now, currentExpiration);

  key.expiresAt = new Date(
    base + additionalDays * 86400000
  ).toISOString();

  key.status = key.guildId ? "active" : "available";

  saveKeys(database);

  addLog(
    "KEY_RENEWED",
    `KEY ${code} renovada por ${additionalDays} dias`,
    key.guildId,
    OWNER_ID
  );

  return key;
}

// ======================================================
// REVOGAÇÃO DE KEY
// ======================================================

function revokeKey(code, reason = "Não informado") {
  const database = getKeys();

  const key = database.keys.find(item =>
    item.code === code
  );

  if (!key) {
    throw new Error("KEY não encontrada.");
  }

  if (key.status === "revoked") {
    throw new Error("Essa KEY já foi revogada.");
  }

  key.status = "revoked";
  key.revokedAt = new Date().toISOString();
  key.revokeReason = reason;

  saveKeys(database);

  const data = getData();

  data.statistics.keysRevoked++;
  saveData(data);

  addLog(
    "KEY_REVOKED",
    `KEY ${code} revogada: ${reason}`,
    key.guildId,
    OWNER_ID
  );

  return key;
}

// ======================================================
// LISTAGEM E CONSULTA
// ======================================================

function getKeyStatistics() {
  const database = getKeys();

  return {
    total: database.keys.length,

    available: database.keys.filter(
      key => key.status === "available"
    ).length,

    active: database.keys.filter(
      key => key.status === "active"
    ).length,

    expired: database.keys.filter(
      key => key.status === "expired"
    ).length,

    revoked: database.keys.filter(
      key => key.status === "revoked"
    ).length
  };
}

function getServerStatistics() {
  const database = getGuilds();

  return {
    total: Object.keys(database.guilds).length,
    connected: client.guilds.cache.size
  };
}

// ======================================================
// PAINEL GERAL — PÁGINAS
// ======================================================

const OWNER_PAGES = [
  "dashboard",
  "keys",
  "servers",
  "buyers",
  "control",
  "logs"
];

function ownerPanelEmbed(page) {
  const data = getData();
  const keyStats = getKeyStatistics();
  const serverStats = getServerStatistics();

  const embeds = {

    dashboard: createEmbed(
      "ZYPhor • Painel Global",
      [
        `**Versão:** ${BOT_VERSION}`,
        `**Status:** ${client.isReady() ? "Online" : "Inicializando"}`,
        `**Servidores conectados:** ${serverStats.connected}`,
        `**Servidores registrados:** ${serverStats.total}`,
        "",
        `**KEYs criadas:** ${keyStats.total}`,
        `**KEYs ativas:** ${keyStats.active}`,
        `**KEYs disponíveis:** ${keyStats.available}`,
        `**KEYs expiradas:** ${keyStats.expired}`,
        "",
        `**Transferências:** ${data.statistics.transfers}`,
        `**Manutenção:** ${data.maintenance ? "Ativada" : "Desativada"}`
      ].join("\n")
    ),

    keys: createEmbed(
      "ZYPhor • Gerenciamento de KEYs",
      [
        `**Total:** ${keyStats.total}`,
        `**Disponíveis:** ${keyStats.available}`,
        `**Ativas:** ${keyStats.active}`,
        `**Expiradas:** ${keyStats.expired}`,
        `**Revogadas:** ${keyStats.revoked}`,
        "",
        "Use os botões abaixo para gerenciar as KEYs."
      ].join("\n")
    ),

    servers: createEmbed(
      "ZYPhor • Servidores",
      [
        `**Conectados:** ${serverStats.connected}`,
        `**Registrados:** ${serverStats.total}`,
        "",
        "Gerencie os servidores vinculados às licenças."
      ].join("\n")
    ),

    buyers: createEmbed(
      "ZYPhor • Compradores",
      [
        `**KEYs cadastradas:** ${keyStats.total}`,
        "",
        "Consulte o histórico de licenças dos compradores."
      ].join("\n")
    ),

    control: createEmbed(
      "ZYPhor • Controle do Bot",
      [
        `**Manutenção:** ${data.maintenance ? "Ativada" : "Desativada"}`,
        `**Servidores:** ${serverStats.connected}`,
        `**KEYs criadas:** ${data.statistics.keysCreated}`,
        `**KEYs revogadas:** ${data.statistics.keysRevoked}`,
        `**Transferências:** ${data.statistics.transfers}`
      ].join("\n")
    ),

    logs: createEmbed(
      "ZYPhor • Registros",
      "Consulte os últimos acontecimentos registrados pelo sistema."
    )
  };

  return embeds[page] || embeds.dashboard;
}

// ======================================================
// COMPONENTES DO PAINEL GERAL
// ======================================================

function ownerPanelRows(page) {
  const index = OWNER_PAGES.indexOf(page);

  const navigation = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("owner_prev")
      .setEmoji("◀️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(index <= 0),

    new ButtonBuilder()
      .setCustomId("owner_next")
      .setEmoji("▶️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(index >= OWNER_PAGES.length - 1),

    new ButtonBuilder()
      .setCustomId("owner_refresh")
      .setEmoji("🔄")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("owner_close")
      .setEmoji(EMOJIS.sair)
      .setStyle(ButtonStyle.Secondary)
  );

  const actions = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("owner_create_key")
      .setLabel("Criar KEY")
      .setEmoji(EMOJIS.adicionar)
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("owner_list_keys")
      .setLabel("Listar KEYs")
      .setEmoji(EMOJIS.copy)
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("owner_search_key")
      .setLabel("Consultar KEY")
      .setEmoji(EMOJIS.config)
      .setStyle(ButtonStyle.Secondary)
  );

  const management = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("owner_action")
      .setPlaceholder("Gerenciamento global")
      .addOptions(
        {
          label: "Renovar KEY",
          value: "renew_key"
        },
        {
          label: "Revogar KEY",
          value: "revoke_key"
        },
        {
          label: "Consultar servidor",
          value: "search_server"
        },
        {
          label: "Consultar comprador",
          value: "search_buyer"
        },
        {
          label: "Ver registros",
          value: "view_logs"
        },
        {
          label: "Controle de manutenção",
          value: "maintenance"
        }
      )
  );

  return [navigation, actions, management];
}

// ======================================================
// ABRIR PAINEL GERAL
// ======================================================

async function openOwnerPanel(message) {
  if (!canUseGlobalPanel(message.author.id)) {
    return message.reply({
      content: `${EMOJIS.proibicao} Você não tem autorização para acessar esse painel.`
    });
  }

  return message.reply({
    embeds: [ownerPanelEmbed("dashboard")],
    components: ownerPanelRows("dashboard")
  });
}

// ======================================================
// MODAL PARA CRIAR KEY
// ======================================================

function createKeyModal() {
  const modal = new ModalBuilder()
    .setCustomId("owner_create_key_modal")
    .setTitle("Criar nova KEY");

  const buyer = new TextInputBuilder()
    .setCustomId("buyer_id")
    .setLabel("ID do comprador")
    .setPlaceholder("Digite o ID do Discord")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMinLength(17)
    .setMaxLength(20);

  const duration = new TextInputBuilder()
    .setCustomId("duration")
    .setLabel("Duração em dias")
    .setPlaceholder("30")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setValue("30");

  const note = new TextInputBuilder()
    .setCustomId("note")
    .setLabel("Observação")
    .setPlaceholder("Observação opcional")
    .setStyle(TextInputStyle.Short)
    .setRequired(false);

  const invite = new TextInputBuilder()
    .setCustomId("invite")
    .setLabel("Link associado (opcional)")
    .setPlaceholder("https://discord.gg/...")
    .setStyle(TextInputStyle.Short)
    .setRequired(false);

  modal.addComponents(
    new ActionRowBuilder().addComponents(buyer),
    new ActionRowBuilder().addComponents(duration),
    new ActionRowBuilder().addComponents(note),
    new ActionRowBuilder().addComponents(invite)
  );

  return modal;
}

// ======================================================
// PROCESSAMENTO DE CRIAÇÃO DE KEY
// ======================================================

async function handleCreateKeyModal(interaction) {
  if (!isOwner(interaction.user.id)) {
    return replyPrivate(interaction, "Acesso negado.");
  }

  const buyerId = interaction.fields.getTextInputValue("buyer_id");
  const duration = Number(
    interaction.fields.getTextInputValue("duration")
  );

  const note = interaction.fields.getTextInputValue("note");
  const invite = interaction.fields.getTextInputValue("invite");

  try {
    const key = generateKey({
      buyerId,
      durationDays: duration,
      note,
      invite
    });

    return replyPrivate(
      interaction,
      [
        `${EMOJIS.check} **KEY criada com sucesso!**`,
        "",
        `**KEY:** \`${key.code}\``,
        `**Comprador:** <@${key.buyerId}>`,
        `**Duração:** ${key.durationDays} dias`,
        `**Criada:** ${formatDate()}`,
        "",
        "Envie a KEY ao comprador de forma privada."
      ].join("\n")
    );

  } catch (error) {
    return replyPrivate(
      interaction,
      `${EMOJIS.cross} ${error.message}`
    );
  }
}

// ======================================================
// LISTAR KEYS
// ======================================================

async function listKeys(interaction) {
  if (!isOwner(interaction.user.id)) {
    return replyPrivate(interaction, "Acesso negado.");
  }

  const database = getKeys();

  if (!database.keys.length) {
    return replyPrivate(interaction, "Nenhuma KEY cadastrada.");
  }

  const recent = database.keys.slice(-15).reverse();

  const description = recent.map((key, index) => {
    return [
      `**${index + 1}.** \`${key.code}\``,
      `Comprador: <@${key.buyerId}>`,
      `Status: ${key.status}`,
      `Servidor: ${key.guildId || "Não vinculado"}`
    ].join("\n");
  }).join("\n\n");

  return replyPrivate(
    interaction,
    `**Últimas KEYs cadastradas:**\n\n${description}`
  );
}

// ======================================================
// COMANDOS DE KEY
// ======================================================

async function processKeyCommand(message, args) {
  if (!isOwner(message.author.id)) {
    return message.reply("Você não tem autorização para gerenciar KEYs.");
  }

  const command = args[0]?.toLowerCase();

  if (command === "criarkey") {
    return message.reply({
      content: "Use o botão **Criar KEY** no painel geral."
    });
  }

  if (command === "listarkeys") {
    const database = getKeys();

    const description = database.keys.length
      ? database.keys.slice(-10).reverse().map(key =>
          `\`${key.code}\` • ${key.status} • <@${key.buyerId}>`
        ).join("\n")
      : "Nenhuma KEY cadastrada.";

    return message.reply(description);
  }

  if (command === "consultarkey") {
    const code = args[1];
    const key = code ? findKey(code) : null;

    if (!key) {
      return message.reply("KEY não encontrada. Informe o código.");
    }

    return message.reply({
      embeds: [
        createEmbed(
          "Consulta de KEY",
          [
            `**Código:** \`${key.code}\``,
            `**Comprador:** <@${key.buyerId}>`,
            `**Servidor:** ${key.guildId || "Não vinculado"}`,
            `**Status:** ${key.status}`,
            `**Expiração:** ${key.expiresAt ? formatDate(new Date(key.expiresAt)) : "Não ativada"}`
          ].join("\n")
        )
      ]
    });
  }

  if (command === "renovarkey") {
    const code = args[1];
    const days = Number(args[2] || 30);

    try {
      const key = renewKey(code, days);

      return message.reply(
        `${EMOJIS.check} KEY \`${key.code}\` renovada.`
      );
    } catch (error) {
      return message.reply(`${EMOJIS.cross} ${error.message}`);
    }
  }

  if (command === "revogarkey") {
    const code = args[1];
    const reason = args.slice(2).join(" ") || "Não informado";

    try {
      const key = revokeKey(code, reason);

      return message.reply(
        `${EMOJIS.check} KEY \`${key.code}\` revogada.`
      );
    } catch (error) {
      return message.reply(`${EMOJIS.cross} ${error.message}`);
    }
  }
}

// ======================================================
// COMANDO PARA ATIVAR KEY
// ======================================================

async function processUseKey(message, args) {
  if (!message.guild) {
    return message.reply("Ative sua KEY dentro do servidor.");
  }

  const code = args[0];

  if (!code) {
    return message.reply("Use: `!usar key ZYPH-XXXX-XXXX-XXXX`");
  }

  const result = activateLicense(
    code.toUpperCase(),
    message.guild.id,
    message.author.id
  );

  if (!result.success) {
    if (result.transferRequired) {
      return message.reply(
        "Essa KEY já está vinculada a outro servidor. A transferência precisa ser autorizada pelo dono global."
      );
    }

    return message.reply(`${EMOJIS.cross} ${result.message}`);
  }

  return message.reply(
    [
      `${EMOJIS.check} **KEY ativada!**`,
      "",
      `**Servidor:** ${message.guild.name}`,
      `**Expiração:** ${formatDate(new Date(result.key.expiresAt))}`,
      "",
      "A licença foi vinculada a este servidor."
    ].join("\n")
  );
}

// ======================================================
// REGISTRO DE COMANDOS DA PARTE 2
// ======================================================

// Os eventos e interações serão conectados na Parte 4.
// Não iniciar o client nesta parte.

// ======================================================
// FIM DA PARTE 2/4
// ======================================================// ======================================================
// ZYPHOR DIÁRIOS — PARTE 3/4
// CONFIGURAÇÃO, DIÁRIOS, INSCRIÇÕES, SALAS E BLACK
// ======================================================

// ======================================================
// LICENÇA DO SERVIDOR
// ======================================================

function getGuildLicense(guildId) {
  const database = getKeys();

  return database.keys.find(key =>
    key.guildId === guildId &&
    key.status === "active" &&
    key.expiresAt &&
    new Date(key.expiresAt).getTime() > Date.now()
  ) || null;
}

function hasValidLicense(guildId) {
  return Boolean(getGuildLicense(guildId));
}

// ======================================================
// PAINEL DE CONFIGURAÇÃO
// ======================================================

const CONFIG_SECTIONS = [
  { label: "Diários", value: "diaries", description: "Criar e editar diários" },
  { label: "Horários", value: "schedules", description: "Configurar horários" },
  { label: "Cargos", value: "roles", description: "Configurar equipe e permissões" },
  { label: "Canais", value: "channels", description: "Selecionar canais do sistema" },
  { label: "Salas", value: "rooms", description: "Configurar salas manuais" },
  { label: "Tickets", value: "tickets", description: "Configurar atendimento" },
  { label: "BLACK", value: "black", description: "Configurar registros" },
  { label: "Telagem", value: "telagem", description: "Configurar telagem" },
  { label: "Segurança", value: "security", description: "Anti-link, flood e spam" },
  { label: "Aparência", value: "appearance", description: "Editar textos e imagens" },
  { label: "Logs", value: "logs", description: "Configurar registros do bot" }
];

function configMainEmbed(guild) {
  const config = getGuildConfig(guild.id);
  const license = getGuildLicense(guild.id);

  return createEmbed(
    `${EMOJIS.settings} Configuração — ${guild.name}`,
    [
      `**Licença:** ${license ? "Ativa" : "Inativa ou expirada"}`,
      `**Diários:** ${config.diaries.length}`,
      `**Horários:** ${config.schedules.length}`,
      `**Tickets:** ${config.tickets.categories.length} categorias`,
      "",
      "Selecione abaixo a seção que deseja configurar.",
      "",
      `${EMOJIS.lock} As configurações são individuais deste servidor.`
    ].join("\n")
  );
}

function configMainRows() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId("config_section")
    .setPlaceholder("Selecione uma seção")
    .addOptions(CONFIG_SECTIONS);

  return [
    new ActionRowBuilder().addComponents(menu)
  ];
}

async function openConfigPanel(interaction) {
  if (!interaction.guild) {
    return replyPrivate(interaction, "Use /config dentro de um servidor.");
  }

  if (!canManageGuild(interaction.member, interaction.guild.id)) {
    return replyPrivate(interaction, "Você não tem permissão para configurar este servidor.");
  }

  if (!hasValidLicense(interaction.guild.id)) {
    return replyPrivate(
      interaction,
      "Este servidor não possui uma KEY ativa. Ative uma licença antes de usar a configuração."
    );
  }

  return interaction.reply({
    embeds: [configMainEmbed(interaction.guild)],
    components: configMainRows(),
    flags: MessageFlags.Ephemeral
  });
}

// ======================================================
// PAINÉIS DAS SEÇÕES
// ======================================================

function configSectionEmbed(guild, section) {
  const config = getGuildConfig(guild.id);

  const descriptions = {
    diaries: `Diários cadastrados: **${config.diaries.length}**`,
    schedules: `Horários cadastrados: **${config.schedules.length}**`,
    roles: "Configure os cargos responsáveis pelos sistemas.",
    channels: "Selecione os canais utilizados pelo bot.",
    rooms: "Gerencie os perfis e registros das salas.",
    tickets: `Categorias de tickets: **${config.tickets.categories.length}**`,
    black: "Configure o canal e a equipe de análise BLACK.",
    telagem: `Limite simultâneo por membro da SS: **${config.telagem.maxPerStaff}**`,
    security: "Configure anti-link, anti-flood e anti-spam.",
    appearance: "Configure título, descrição e imagem.",
    logs: "Escolha o canal que receberá os registros."
  };

  return createEmbed(
    `Configuração • ${section}`,
    descriptions[section] || "Seção de configuração."
  );
}

function configSectionRows(section) {
  const rows = [];

  if (section === "channels") {
    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("config_channel_panel")
          .setPlaceholder("Canal do painel")
          .setChannelTypes(ChannelType.GuildText)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("config_channel_registration")
          .setPlaceholder("Canal de inscrições")
          .setChannelTypes(ChannelType.GuildText)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("config_channel_rooms")
          .setPlaceholder("Canal de salas")
          .setChannelTypes(ChannelType.GuildText)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("config_channel_black")
          .setPlaceholder("Canal BLACK")
          .setChannelTypes(ChannelType.GuildText)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("config_channel_logs")
          .setPlaceholder("Canal de logs")
          .setChannelTypes(ChannelType.GuildText)
      )
    );
  }

  if (section === "roles") {
    rows.push(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId("config_role_admin")
          .setPlaceholder("Cargo de ADM")
          .setMinValues(1)
          .setMaxValues(5)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId("config_role_staff")
          .setPlaceholder("Cargos da equipe")
          .setMinValues(1)
          .setMaxValues(10)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId("config_role_support")
          .setPlaceholder("Cargo de suporte")
          .setMinValues(1)
          .setMaxValues(5)
      )
    );
  }

  if (section === "diaries") {
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("diary_manage_select")
          .setPlaceholder("Selecionar diário")
          .addOptions([
            {
              label: "Criar novo diário",
              value: "create"
            },
            {
              label: "Listar diários",
              value: "list"
            }
          ])
      )
    );
  }

  if (section === "schedules") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("schedule_create")
        .setLabel("Criar horário")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji(EMOJIS.adicionar)
    );
  }

  if (section === "rooms") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("room_profiles")
        .setLabel("Ver perfis de sala")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji(EMOJIS.sala)
    );
  }

  if (section === "tickets") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("ticket_category_create")
        .setLabel("Criar categoria")
        .setStyle(ButtonStyle.Secondary)
    );
  }

  if (section === "black") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("black_config")
        .setLabel("Configurar BLACK")
        .setStyle(ButtonStyle.Secondary)
    );
  }

  if (section === "telagem") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("telagem_config")
        .setLabel("Editar telagem")
        .setStyle(ButtonStyle.Secondary)
    );
  }

  if (section === "security") {
    rows.push(
      new StringSelectMenuBuilder()
        .setCustomId("security_toggle")
        .setPlaceholder("Escolha o sistema")
        .addOptions([
          { label: "Anti-link", value: "antiLink" },
          { label: "Anti-flood", value: "antiFlood" },
          { label: "Anti-spam", value: "antiSpam" }
        ])
    );
  }

  if (section === "appearance") {
    rows.push(
      new ButtonBuilder()
        .setCustomId("appearance_edit")
        .setLabel("Editar aparência")
        .setStyle(ButtonStyle.Secondary)
    );
  }

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("config_back")
        .setLabel("Voltar")
        .setEmoji(EMOJIS.back)
        .setStyle(ButtonStyle.Secondary)
    )
  );

  return rows.map(row => {
    if (row instanceof ButtonBuilder) {
      return new ActionRowBuilder().addComponents(row);
    }

    return row;
  });
}

// ======================================================
// MODAL DE CRIAÇÃO DE DIÁRIO
// ======================================================

function createDiaryModal() {
  const modal = new ModalBuilder()
    .setCustomId("diary_create_modal")
    .setTitle("Criar diário");

  const name = new TextInputBuilder()
    .setCustomId("name")
    .setLabel("Nome do diário")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(80);

  const mode = new TextInputBuilder()
    .setCustomId("mode")
    .setLabel("Modalidade")
    .setPlaceholder("1x1, 2x2, 3x3, 4x4 ou Mapa Aberto")
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const description = new TextInputBuilder()
    .setCustomId("description")
    .setLabel("Descrição")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(1000);

  const capacity = new TextInputBuilder()
    .setCustomId("capacity")
    .setLabel("Vagas disponíveis")
    .setPlaceholder("Exemplo: 20")
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(name),
    new ActionRowBuilder().addComponents(mode),
    new ActionRowBuilder().addComponents(description),
    new ActionRowBuilder().addComponents(capacity)
  );

  return modal;
}

// ======================================================
// SALVAR DIÁRIO
// ======================================================

function createDiary(guildId, values, creatorId) {
  const capacity = Number(values.capacity);

  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
    throw new Error("Quantidade de vagas inválida.");
  }

  const validModes = [
    "1x1",
    "2x2",
    "3x3",
    "4x4",
    "mapa aberto"
  ];

  if (!validModes.includes(values.mode.toLowerCase())) {
    throw new Error("Modalidade inválida.");
  }

  const config = getGuildConfig(guildId);

  const diary = {
    id: createId("DIARY"),
    guildId,
    name: values.name,
    mode: values.mode,
    description: values.description || "",
    capacity,
    status: "draft",
    registrations: 0,
    claimedBy: null,
    createdBy: creatorId,
    createdAt: new Date().toISOString()
  };

  config.diaries.push(diary);

  updateGuildConfig(guildId, current => {
    current.diaries = config.diaries;
  });

  return diary;
}

// ======================================================
// PUBLICAR PAINEL DE DIÁRIOS
// ======================================================

function diaryPublicEmbed(guildId) {
  const config = getGuildConfig(guildId);

  const openDiaries = config.diaries.filter(
    diary => diary.status === "open"
  );

  const description = openDiaries.length
    ? openDiaries.map(diary => [
        `**${diary.name}**`,
        `Modalidade: ${diary.mode}`,
        `Vagas: ${diary.registrations}/${diary.capacity}`,
        `Descrição: ${diary.description || "Sem descrição"}`
      ].join("\n")).join("\n\n")
    : "Nenhum diário está aberto no momento.";

  return createEmbed(
    config.appearance.title,
    `${config.appearance.description}\n\n${description}`
  );
}

function diaryPublicRows(guildId) {
  const config = getGuildConfig(guildId);

  const diaries = config.diaries.filter(
    diary => diary.status === "open"
  );

  if (!diaries.length) return [];

  const menu = new StringSelectMenuBuilder()
    .setCustomId("public_diary_select")
    .setPlaceholder("Escolha um diário")
    .addOptions(
      diaries.slice(0, 25).map(diary => ({
        label: diary.name.slice(0, 100),
        description: `${diary.mode} • ${diary.registrations}/${diary.capacity}`,
        value: diary.id
      }))
    );

  return [
    new ActionRowBuilder().addComponents(menu)
  ];
}

async function publishDiaries(guild, channel) {
  await channel.send({
    embeds: [diaryPublicEmbed(guild.id)],
    components: diaryPublicRows(guild.id)
  });
}

// ======================================================
// INSCRIÇÕES GRATUITAS
// ======================================================

function createRegistration(guildId, diaryId, userId) {
  const lockKey = `${guildId}:${diaryId}`;

  if (!acquireRegistrationLock(lockKey)) {
    throw new Error("Outra inscrição está sendo processada. Tente novamente.");
  }

  try {
    const config = getGuildConfig(guildId);
    const diary = config.diaries.find(item => item.id === diaryId);

    if (!diary || diary.status !== "open") {
      throw new Error("Esse diário não está aberto.");
    }

    if (findRegistration(guildId, userId, diaryId)) {
      throw new Error("Você já possui uma inscrição neste diário.");
    }

    const matches = getMatches();

    const currentCount = matches.registrations.filter(registration =>
      registration.guildId === guildId &&
      registration.diaryId === diaryId &&
      ["pending", "approved"].includes(registration.status)
    ).length;

    if (currentCount >= diary.capacity) {
      throw new Error("Não há mais vagas disponíveis.");
    }

    const registration = {
      id: createId("REG"),
      guildId,
      diaryId,
      userId,
      status: "pending",
      threadId: null,
      createdAt: new Date().toISOString(),
      reviewedBy: null,
      reviewedAt: null
    };

    matches.registrations.push(registration);
    saveMatches(matches);

    addLog(
      "REGISTRATION_CREATED",
      `Inscrição criada para ${userId} no diário ${diary.name}`,
      guildId,
      userId
    );

    return registration;

  } finally {
    releaseRegistrationLock(lockKey);
  }
}

// ======================================================
// CRIAR ATENDIMENTO PRIVADO DA INSCRIÇÃO
// ======================================================

async function createRegistrationThread(guild, registration) {
  const config = getGuildConfig(guild.id);

  const parentId = config.channels.registrations;

  if (!parentId) {
    throw new Error("O canal de inscrições ainda não foi configurado.");
  }

  const parent = await guild.channels.fetch(parentId);

  if (!parent || !parent.threads) {
    throw new Error("O canal configurado não aceita tópicos.");
  }

  const diary = config.diaries.find(
    item => item.id === registration.diaryId
  );

  const thread = await parent.threads.create({
    name: `inscricao-${registration.userId}`,
    type: ChannelType.PrivateThread,
    invitable: false,
    autoArchiveDuration: 1440,
    reason: "Inscrição privada no ZYPhor Diários"
  });

  await thread.members.add(registration.userId);

  const staffRoles = config.roles.admin.concat(config.roles.staff);

  for (const roleId of [...new Set(staffRoles)]) {
    const role = guild.roles.cache.get(roleId);

    if (!role) continue;

    const members = role.members;

    for (const member of members.values()) {
      try {
        await thread.members.add(member.id);
      } catch {}
    }
  }

  const matches = getMatches();

  const stored = matches.registrations.find(
    item => item.id === registration.id
  );

  if (stored) {
    stored.threadId = thread.id;
    saveMatches(matches);
  }

  await thread.send({
    embeds: [
      createEmbed(
        "Inscrição recebida",
        [
          `**Jogador:** <@${registration.userId}>`,
          `**Diário:** ${diary?.name || "Desconhecido"}`,
          `**Modalidade:** ${diary?.mode || "Não definida"}`,
          "",
          "Converse com a equipe responsável.",
          "Sua inscrição está aguardando análise."
        ].join("\n")
      )
    ]
  });

  return thread;
}

// ======================================================
// APROVAR OU REJEITAR INSCRIÇÃO
// ======================================================

async function reviewRegistration(guildId, registrationId, staffId, status) {
  if (!["approved", "rejected"].includes(status)) {
    throw new Error("Status inválido.");
  }

  const database = getMatches();

  const registration = database.registrations.find(
    item => item.id === registrationId &&
    item.guildId === guildId
  );

  if (!registration) {
    throw new Error("Inscrição não encontrada.");
  }

  if (registration.status !== "pending") {
    throw new Error("Essa inscrição já foi analisada.");
  }

  registration.status = status;
  registration.reviewedBy = staffId;
  registration.reviewedAt = new Date().toISOString();

  saveMatches(database);

  addLog(
    "REGISTRATION_REVIEWED",
    `Inscrição ${registrationId} marcada como ${status}`,
    guildId,
    staffId
  );

  return registration;
}

// ======================================================
// PAINEL DE APROVAÇÃO
// ======================================================

function registrationReviewRows(registrationId) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`registration_approve:${registrationId}`)
        .setLabel("Aprovar")
        .setEmoji(EMOJIS.role)
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId(`registration_reject:${registrationId}`)
        .setLabel("Rejeitar")
        .setEmoji(EMOJIS.cross)
        .setStyle(ButtonStyle.Secondary)
    )
  ];
}

// ======================================================
// SALAS MANUAIS
// ======================================================

function createRoom(guildId, type, creatorId) {
  const profiles = getRooms();

  const profile = profiles.profiles[type];

  if (!profile) {
    throw new Error("Perfil de sala desconhecido.");
  }

  const room = {
    id: createId("ROOM"),
    guildId,
    type,
    profile: structuredClone(profile),
    roomCode: null,
    password: null,
    creatorId,
    status: "waiting_credentials",
    createdAt: new Date().toISOString()
  };

  profiles.rooms.push(room);
  saveRooms(profiles);

  addLog(
    "ROOM_CREATED",
    `Sala ${type} criada`,
    guildId,
    creatorId
  );

  return room;
}

function setRoomCredentials(roomId, roomCode, password) {
  const database = getRooms();

  const room = database.rooms.find(item =>
    item.id === roomId
  );

  if (!room) {
    throw new Error("Sala não encontrada.");
  }

  if (!roomCode || !password) {
    throw new Error("ID e senha são obrigatórios.");
  }

  room.roomCode = String(roomCode);
  room.password = String(password);
  room.status = "ready";
  room.updatedAt = new Date().toISOString();

  saveRooms(database);

  return room;
}

// ======================================================
// BLACK — REGISTROS
// ======================================================

function createBlackRecord({
  guildId,
  ffId,
  discordId,
  evidence,
  reason,
  registrarId
}) {
  if (!ffId || !/^\d{5,20}$/.test(ffId)) {
    throw new Error("FF ID inválido.");
  }

  if (!discordId || !/^\d{17,20}$/.test(discordId)) {
    throw new Error("ID do Discord inválido.");
  }

  if (!reason || reason.length < 3) {
    throw new Error("Informe o motivo.");
  }

  const database = getBlacklist();

  const record = {
    id: createId("BLACK"),
    guildId,
    ffId,
    discordId,
    evidence: evidence || null,
    reason,
    registrarId,
    status: "review",
    createdAt: new Date().toISOString(),
    reviewedBy: null,
    reviewReason: null
  };

  database.records.push(record);
  saveBlacklist(database);

  addLog(
    "BLACK_CREATED",
    `Registro BLACK criado para FF ID ${ffId}`,
    guildId,
    registrarId
  );

  return record;
}

function reviewBlackRecord(recordId, staffId, status, reason = "") {
  const database = getBlacklist();

  const record = database.records.find(item =>
    item.id === recordId
  );

  if (!record) {
    throw new Error("Registro BLACK não encontrado.");
  }

  if (!["confirmed", "revised", "removed"].includes(status)) {
    throw new Error("Status inválido.");
  }

  record.status = status;
  record.reviewedBy = staffId;
  record.reviewReason = reason;
  record.reviewedAt = new Date().toISOString();

  saveBlacklist(database);

  addLog(
    "BLACK_REVIEWED",
    `Registro ${recordId} atualizado para ${status}`,
    record.guildId,
    staffId
  );

  return record;
}

// ======================================================
// SEGURANÇA — ANTI-LINK, FLOOD E SPAM
// ======================================================

const securityMessageCache = new Map();

const URL_PATTERN = /https?:\/\/|www\./i;

function isSecurityExempt(message, config) {
  if (config.security.exemptChannels.includes(message.channel.id)) {
    return true;
  }

  return config.security.exemptRoles.some(roleId =>
    message.member?.roles.cache.has(roleId)
  );
}

async function processSecurity(message) {
  if (!message.guild || message.author.bot) return;

  const config = getGuildConfig(message.guild.id);

  if (isSecurityExempt(message, config)) return;

  const settings = config.security;
  const now = Date.now();

  const key = `${message.guild.id}:${message.author.id}`;

  const previous = securityMessageCache.get(key) || {
    messages: [],
    contents: []
  };

  previous.messages = previous.messages.filter(
    timestamp => now - timestamp < 10000
  );

  previous.contents = previous.contents.filter(
    item => now - item.timestamp < 10000
  );

  previous.messages.push(now);

  const normalized = message.content.trim().toLowerCase();

  let reason = null;

  if (
    settings.antiLink &&
    URL_PATTERN.test(message.content)
  ) {
    reason = "Anti-link";
  }

  if (
    settings.antiFlood &&
    previous.messages.length > 6
  ) {
    reason = "Anti-flood";
  }

  if (settings.antiSpam && normalized.length > 0) {
    const duplicates = previous.contents.filter(
      item => item.content === normalized
    );

    if (duplicates.length >= 2) {
      reason = "Anti-spam";
    }

    previous.contents.push({
      content: normalized,
      timestamp: now
    });
  }

  securityMessageCache.set(key, previous);

  if (!reason) return;

  try {
    await message.delete();
  } catch {}

  addLog(
    "SECURITY_TRIGGERED",
    `${reason} acionado por ${message.author.tag}`,
    message.guild.id,
    message.author.id
  );

  if (settings.action === "warn") {
    try {
      await message.channel.send({
        content: `${EMOJIS.warn} <@${message.author.id}>, sua mensagem foi identificada pelo sistema ${reason}.`
      });
    } catch {}
  }
}

// ======================================================
// TICKETS — ESTRUTURA DE CATEGORIAS
// ======================================================

function createTicketCategory(guildId, values, creatorId) {
  const category = {
    id: createId("TICKET"),
    name: values.name,
    description: values.description || "",
    emoji: values.emoji || null,
    responsibleRole: values.responsibleRole || null,
    questions: values.questions || [],
    enabled: true,
    createdBy: creatorId,
    createdAt: new Date().toISOString()
  };

  updateGuildConfig(guildId, config => {
    config.tickets.categories.push(category);
  });

  return category;
}

// ======================================================
// TELAGEM — ESTRUTURA
// ======================================================

function createTelagemRecord(guildId, userId, staffId, type) {
  const database = getMatches();

  const active = database.matches.filter(match =>
    match.guildId === guildId &&
    match.type === "telagem" &&
    match.staffId === staffId &&
    match.status === "active"
  );

  const config = getGuildConfig(guildId);

  if (active.length >= config.telagem.maxPerStaff) {
    throw new Error("Você atingiu o limite de telagens simultâneas.");
  }

  const record = {
    id: createId("SS"),
    guildId,
    type: "telagem",
    platform: type,
    userId,
    staffId,
    status: "active",
    createdAt: new Date().toISOString()
  };

  database.matches.push(record);
  saveMatches(database);

  return record;
}

// ======================================================
// FIM DA PARTE 3/4
// A PARTE 4 VAI CONECTAR OS COMANDOS E INTERAÇÕES.
// ======================================================// ======================================================
// PARTE 4/4 — EVENTOS, COMANDOS E INTERAÇÕES
// ======================================================

// ======================================================
// MODAIS AUXILIARES
// ======================================================

function simpleModal(id, title, fields) {
  const modal = new ModalBuilder()
    .setCustomId(id)
    .setTitle(title);

  for (const field of fields) {
    const input = new TextInputBuilder()
      .setCustomId(field.id)
      .setLabel(field.label)
      .setStyle(field.paragraph
        ? TextInputStyle.Paragraph
        : TextInputStyle.Short)
      .setRequired(field.required ?? true);

    if (field.placeholder) {
      input.setPlaceholder(field.placeholder);
    }

    if (field.value) {
      input.setValue(field.value);
    }

    if (field.maxLength) {
      input.setMaxLength(field.maxLength);
    }

    modal.addComponents(
      new ActionRowBuilder().addComponents(input)
    );
  }

  return modal;
}

function diaryManagementRows(config) {
  const rows = [];

  for (const diary of config.diaries.slice(0, 20)) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`diary_toggle:${diary.id}`)
          .setLabel(
            diary.status === "open"
              ? `Pausar: ${diary.name.slice(0, 35)}`
              : `Abrir: ${diary.name.slice(0, 35)}`
          )
          .setStyle(ButtonStyle.Secondary)
      )
    );
  }

  return rows;
}

// ======================================================
// PAINEL DE CONFIGURAÇÃO — INTERAÇÕES
// ======================================================

async function handleConfigSection(interaction) {
  const section = interaction.values[0];

  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  return interaction.update({
    embeds: [
      configSectionEmbed(interaction.guild, section)
    ],
    components: configSectionRows(section)
  });
}

async function handleConfigChannel(interaction) {
  const mapping = {
    config_channel_panel: "panel",
    config_channel_registration: "registrations",
    config_channel_rooms: "rooms",
    config_channel_black: "blacklist",
    config_channel_logs: "logs"
  };

  const field = mapping[interaction.customId];

  if (!field) return;

  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  const channelId = interaction.values[0];

  updateGuildConfig(interaction.guildId, config => {
    config.channels[field] = channelId;
  });

  return replyPrivate(
    interaction,
    `${EMOJIS.check} Canal configurado com sucesso.`
  );
}

async function handleConfigRole(interaction) {
  const mapping = {
    config_role_admin: "admin",
    config_role_staff: "staff",
    config_role_support: "support"
  };

  const field = mapping[interaction.customId];

  if (!field) return;

  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  updateGuildConfig(interaction.guildId, config => {
    config.roles[field] = interaction.values;
  });

  return replyPrivate(
    interaction,
    `${EMOJIS.check} Cargos atualizados.`
  );
}

// ======================================================
// CRIAÇÃO E PUBLICAÇÃO DE DIÁRIOS
// ======================================================

async function handleDiaryCreate(interaction) {
  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  const values = {
    name: interaction.fields.getTextInputValue("name"),
    mode: interaction.fields.getTextInputValue("mode"),
    description: interaction.fields.getTextInputValue("description"),
    capacity: interaction.fields.getTextInputValue("capacity")
  };

  try {
    const diary = createDiary(
      interaction.guildId,
      values,
      interaction.user.id
    );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`diary_toggle:${diary.id}`)
        .setLabel("Abrir diário")
        .setStyle(ButtonStyle.Secondary)
    );

    return interaction.reply({
      content: `${EMOJIS.check} Diário **${diary.name}** criado como rascunho.`,
      components: [row],
      flags: MessageFlags.Ephemeral
    });

  } catch (error) {
    return replyPrivate(interaction, `${EMOJIS.cross} ${error.message}`);
  }
}

async function handleDiaryToggle(interaction, diaryId) {
  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  const config = getGuildConfig(interaction.guildId);
  const diary = config.diaries.find(item => item.id === diaryId);

  if (!diary) {
    return replyPrivate(interaction, "Diário não encontrado.");
  }

  diary.status = diary.status === "open" ? "paused" : "open";

  updateGuildConfig(interaction.guildId, current => {
    current.diaries = config.diaries;
  });

  addLog(
    "DIARY_STATUS",
    `Diário ${diary.name}: ${diary.status}`,
    interaction.guildId,
    interaction.user.id
  );

  return interaction.update({
    content: `${EMOJIS.check} Diário **${diary.name}** agora está: **${diary.status}**.`,
    embeds: [],
    components: []
  });
}

async function handleDiaryList(interaction) {
  const config = getGuildConfig(interaction.guildId);

  if (!config.diaries.length) {
    return replyPrivate(interaction, "Ainda não existem diários cadastrados.");
  }

  const description = config.diaries.map(diary =>
    [
      `**${diary.name}**`,
      `ID: \`${diary.id}\``,
      `Modalidade: ${diary.mode}`,
      `Vagas: ${diary.capacity}`,
      `Status: ${diary.status}`
    ].join("\n")
  ).join("\n\n");

  return interaction.reply({
    embeds: [createEmbed("Diários cadastrados", description)],
    components: diaryManagementRows(config),
    flags: MessageFlags.Ephemeral
  });
}

// ======================================================
// INSCRIÇÃO PÚBLICA
// ======================================================

async function handlePublicDiarySelect(interaction) {
  const diaryId = interaction.values[0];

  try {
    const registration = createRegistration(
      interaction.guildId,
      diaryId,
      interaction.user.id
    );

    await interaction.deferReply({
      flags: MessageFlags.Ephemeral
    });

    const thread = await createRegistrationThread(
      interaction.guild,
      registration
    );

    const reviewMessage = await thread.send({
      content: "Equipe responsável: analise esta inscrição abaixo.",
      components: registrationReviewRows(registration.id)
    });

    return interaction.editReply({
      content: `${EMOJIS.check} Inscrição criada! Seu atendimento privado: <#${thread.id}>`
    });

  } catch (error) {
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply({
        content: `${EMOJIS.cross} ${error.message}`
      });
    }

    return replyPrivate(interaction, `${EMOJIS.cross} ${error.message}`);
  }
}

async function handleRegistrationReview(interaction, action, registrationId) {
  if (!canManageDiary(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Somente a equipe responsável pode analisar inscrições.");
  }

  const status = action === "approve" ? "approved" : "rejected";

  try {
    const registration = reviewRegistration(
      interaction.guildId,
      registrationId,
      interaction.user.id,
      status
    );

    await interaction.update({
      content: `${EMOJIS.check} Inscrição **${status === "approved" ? "aprovada" : "rejeitada"}** por <@${interaction.user.id}>.`,
      components: []
    });

    try {
      const user = await client.users.fetch(registration.userId);

      await user.send(
        status === "approved"
          ? `Sua inscrição no servidor **${interaction.guild.name}** foi aprovada.`
          : `Sua inscrição no servidor **${interaction.guild.name}** foi rejeitada.`
      );
    } catch {}

  } catch (error) {
    return replyPrivate(interaction, `${EMOJIS.cross} ${error.message}`);
  }
}

// ======================================================
// APARÊNCIA
// ======================================================

function appearanceModal() {
  return simpleModal(
    "appearance_modal",
    "Editar aparência",
    [
      {
        id: "title",
        label: "Título do painel",
        maxLength: 100
      },
      {
        id: "description",
        label: "Descrição",
        paragraph: true,
        maxLength: 1000
      },
      {
        id: "image",
        label: "URL da imagem (opcional)",
        required: false,
        maxLength: 500
      }
    ]
  );
}

async function handleAppearanceModal(interaction) {
  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  const title = interaction.fields.getTextInputValue("title");
  const description = interaction.fields.getTextInputValue("description");
  const image = interaction.fields.getTextInputValue("image");

  if (image && !/^https?:\/\/\S+$/i.test(image)) {
    return replyPrivate(interaction, "A URL da imagem não é válida.");
  }

  updateGuildConfig(interaction.guildId, config => {
    config.appearance.title = title;
    config.appearance.description = description;
    config.appearance.image = image || null;
  });

  return replyPrivate(interaction, `${EMOJIS.check} Aparência atualizada.`);
}

// ======================================================
// SEGURANÇA
// ======================================================

async function handleSecurityToggle(interaction) {
  if (!canManageGuild(interaction.member, interaction.guildId)) {
    return replyPrivate(interaction, "Você não tem autorização.");
  }

  const field = interaction.values[0];

  const enabled = updateGuildConfig(interaction.guildId, config => {
    config.security[field] = !config.security[field];
  }).security[field];

  return replyPrivate(
    interaction,
    `${EMOJIS.check} ${field} agora está ${enabled ? "ativado" : "desativado"}.`
  );
}

// ======================================================
// SALAS MANUAIS
// ======================================================

async function handleRoomProfiles(interaction) {
  const rooms = getRooms();

  const description = Object.entries(rooms.profiles).map(([key, profile]) =>
    `**${profile.name}** — \`${key}\``
  ).join("\n");

  return replyPrivate(
    interaction,
    `**Perfis de sala disponíveis:**\n${description}\n\nUse \`!sala ap\`, \`!sala1\` ou \`!sala2\` para registrar uma sala.`
  );
}

// ======================================================
// PAINEL GLOBAL — NAVEGAÇÃO
// ======================================================

async function handleOwnerButton(interaction) {
  if (!isOwner(interaction.user.id)) {
    return replyPrivate(interaction, "Acesso exclusivo ao dono global.");
  }

  const currentPage = interaction.message.embeds[0]?.title || "";
  let page = OWNER_PAGES.find(item =>
    currentPage.toLowerCase().includes(item)
  ) || "dashboard";

  const index = OWNER_PAGES.indexOf(page);

  if (interaction.customId === "owner_prev") {
    page = OWNER_PAGES[Math.max(0, index - 1)];
  }

  if (interaction.customId === "owner_next") {
    page = OWNER_PAGES[Math.min(OWNER_PAGES.length - 1, index + 1)];
  }

  if (interaction.customId === "owner_refresh") {
    // Mantém a página atual.
  }

  if (interaction.customId === "owner_close") {
    return interaction.update({
      content: "Painel global fechado.",
      embeds: [],
      components: []
    });
  }

  if (interaction.customId === "owner_create_key") {
    return interaction.showModal(createKeyModal());
  }

  if (interaction.customId === "owner_list_keys") {
    return listKeys(interaction);
  }

  if (interaction.customId === "owner_search_key") {
    return interaction.showModal(
      simpleModal("owner_search_key_modal", "Consultar KEY", [
        {
          id: "code",
          label: "Código da KEY",
          placeholder: "ZYPH-XXXX-XXXX-XXXX"
        }
      ])
    );
  }

  return interaction.update({
    embeds: [ownerPanelEmbed(page)],
    components: ownerPanelRows(page)
  });
}

// ======================================================
// AÇÕES DO MENU GLOBAL
// ======================================================

async function handleOwnerAction(interaction) {
  if (!isOwner(interaction.user.id)) {
    return replyPrivate(interaction, "Acesso exclusivo ao dono global.");
  }

  const action = interaction.values[0];

  if (action === "maintenance") {
    const data = getData();

    data.maintenance = !data.maintenance;
    saveData(data);

    addLog(
      "MAINTENANCE",
      `Manutenção: ${data.maintenance}`,
      null,
      OWNER_ID
    );

    return replyPrivate(
      interaction,
      `Manutenção ${data.maintenance ? "ativada" : "desativada"}.`
    );
  }

  if (action === "view_logs") {
    const logs = getLogs().entries.slice(-10).reverse();

    const description = logs.length
      ? logs.map(log =>
          `**${log.type}** — ${log.description}\n${formatDate(new Date(log.date))}`
        ).join("\n\n")
      : "Nenhum registro encontrado.";

    return replyPrivate(interaction, description);
  }

  const modals = {
    renew_key: {
      id: "owner_renew_modal",
      title: "Renovar KEY",
      fields: [
        { id: "code", label: "Código da KEY" },
        { id: "days", label: "Dias adicionais", value: "30" }
      ]
    },
    revoke_key: {
      id: "owner_revoke_modal",
      title: "Revogar KEY",
      fields: [
        { id: "code", label: "Código da KEY" },
        { id: "reason", label: "Motivo", paragraph: true }
      ]
    },
    search_server: {
      id: "owner_server_modal",
      title: "Consultar servidor",
      fields: [
        { id: "guild_id", label: "ID do servidor" }
      ]
    },
    search_buyer: {
      id: "owner_buyer_modal",
      title: "Consultar comprador",
      fields: [
        { id: "buyer_id", label: "ID do comprador" }
      ]
    }
  };

  const selected = modals[action];

  if (selected) {
    return interaction.showModal(
      simpleModal(selected.id, selected.title, selected.fields)
    );
  }
}

// ======================================================
// MODAIS DO PAINEL GLOBAL
// ======================================================

async function handleOwnerModal(interaction) {
  if (!isOwner(interaction.user.id)) {
    return replyPrivate(interaction, "Acesso exclusivo ao dono global.");
  }

  if (interaction.customId === "owner_create_key_modal") {
    return handleCreateKeyModal(interaction);
  }

  if (interaction.customId === "owner_search_key_modal") {
    const code = interaction.fields.getTextInputValue("code").toUpperCase();
    const key = findKey(code);

    if (!key) {
      return replyPrivate(interaction, "KEY não encontrada.");
    }

    return replyPrivate(
      interaction,
      [
        `**KEY:** \`${key.code}\``,
        `**Comprador:** <@${key.buyerId}>`,
        `**Servidor:** ${key.guildId || "Nenhum"}`,
        `**Status:** ${key.status}`,
        `**Expira:** ${key.expiresAt ? formatDate(new Date(key.expiresAt)) : "Não ativada"}`
      ].join("\n")
    );
  }

  if (interaction.customId === "owner_renew_modal") {
    try {
      const key = renewKey(
        interaction.fields.getTextInputValue("code").toUpperCase(),
        Number(interaction.fields.getTextInputValue("days"))
      );

      return replyPrivate(
        interaction,
        `${EMOJIS.check} KEY renovada. Nova expiração: ${formatDate(new Date(key.expiresAt))}`
      );
    } catch (error) {
      return replyPrivate(interaction, error.message);
    }
  }

  if (interaction.customId === "owner_revoke_modal") {
    try {
      const key = revokeKey(
        interaction.fields.getTextInputValue("code").toUpperCase(),
        interaction.fields.getTextInputValue("reason")
      );

      return replyPrivate(
        interaction,
        `${EMOJIS.check} KEY \`${key.code}\` revogada.`
      );
    } catch (error) {
      return replyPrivate(interaction, error.message);
    }
  }

  if (interaction.customId === "owner_server_modal") {
    const guildId = interaction.fields.getTextInputValue("guild_id");
    const guild = client.guilds.cache.get(guildId);
    const key = getKeys().keys.find(item => item.guildId === guildId);

    return replyPrivate(
      interaction,
      [
        `**Servidor:** ${guild?.name || "Não conectado"}`,
        `**ID:** ${guildId}`,
        `**KEY vinculada:** ${key?.code || "Nenhuma"}`,
        `**Status da KEY:** ${key?.status || "Sem licença"}`
      ].join("\n")
    );
  }

  if (interaction.customId === "owner_buyer_modal") {
    const buyerId = interaction.fields.getTextInputValue("buyer_id");

    const keys = getKeys().keys.filter(
      key => key.buyerId === buyerId
    );

    const description = keys.length
      ? keys.map(key =>
          `\`${key.code}\` — ${key.status} — ${key.guildId || "Sem servidor"}`
        ).join("\n")
      : "Nenhuma KEY encontrada para esse comprador.";

    return replyPrivate(interaction, description);
  }

  if (interaction.customId === "appearance_modal") {
    return handleAppearanceModal(interaction);
  }

  if (interaction.customId === "diary_create_modal") {
    return handleDiaryCreate(interaction);
  }
}

// ======================================================
// COMANDOS DE SALA E TELAGEM
// ======================================================

async function processRoomCommand(message, type) {
  if (!message.guild) return;

  if (!canManageDiary(message.member, message.guild.id)) {
    return message.reply("Somente a equipe autorizada pode registrar salas.");
  }

  if (!hasValidLicense(message.guild.id)) {
    return message.reply("Este servidor não possui uma KEY ativa.");
  }

  try {
    const room = createRoom(
      message.guild.id,
      type,
      message.author.id
    );

    return message.reply({
      embeds: [
        createEmbed(
          "Sala registrada",
          [
            `**Perfil:** ${room.profile.name}`,
            `**Código interno:** \`${room.id}\``,
            `**Status:** Aguardando dados da sala`,
            "",
            "O ID e a senha da sala devem ser compartilhados somente com os participantes autorizados, em um canal privado."
          ].join("\n")
        )
      ]
    });
  } catch (error) {
    return message.reply(error.message);
  }
}

async function processTelagemCommand(message, platform) {
  if (!message.guild) return;

  if (!canManageDiary(message.member, message.guild.id)) {
    return message.reply("Somente a equipe autorizada pode iniciar telagens.");
  }

  if (!hasValidLicense(message.guild.id)) {
    return message.reply("Este servidor não possui uma KEY ativa.");
  }

  const target = message.mentions.users.first();

  if (!target) {
    return message.reply(`Use: \`!${platform} @jogador\``);
  }

  try {
    const record = createTelagemRecord(
      message.guild.id,
      target.id,
      message.author.id,
      platform
    );

    return message.reply(
      `${EMOJIS.check} Telagem registrada para <@${target.id}>. Código: \`${record.id}\`.`
    );
  } catch (error) {
    return message.reply(error.message);
  }
}

// ======================================================
// BLACK — COMANDO DE REGISTRO
// ======================================================

async function processBlackCommand(message, args) {
  if (!message.guild) return;

  if (!canManageDiary(message.member, message.guild.id)) {
    return message.reply("Você não tem autorização para registrar no BLACK.");
  }

  const ffId = args[0];
  const discordId = args[1]?.replace(/[<@!>]/g, "");
  const reason = args.slice(2).join(" ");

  try {
    const record = createBlackRecord({
      guildId: message.guild.id,
      ffId,
      discordId,
      reason,
      registrarId: message.author.id
    });

    const config = getGuildConfig(message.guild.id);
    const channel = config.channels.blacklist
      ? await message.guild.channels.fetch(config.channels.blacklist).catch(() => null)
      : null;

    if (channel) {
      await channel.send({
        embeds: [
          createEmbed(
            "Registro BLACK • Em análise",
            [
              `**FF ID:** ${record.ffId}`,
              `**Discord:** <@${record.discordId}>`,
              `**Motivo:** ${record.reason}`,
              `**Registrado por:** <@${record.registrarId}>`,
              `**Data:** ${formatDate(new Date(record.createdAt))}`,
              `**Status:** Em análise`,
              `**Código:** \`${record.id}\``
            ].join("\n")
          )
        ]
      });
    }

    return message.reply(
      `${EMOJIS.check} Registro BLACK criado: \`${record.id}\`.`
    );
  } catch (error) {
    return message.reply(`${EMOJIS.cross} ${error.message}`);
  }
}

// ======================================================
// COMANDOS PREFIXADOS
// ======================================================

async function handlePrefixCommand(message) {
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content
    .slice(PREFIX.length)
    .trim()
    .split(/\s+/);

  const command = args.shift()?.toLowerCase();

  if (!command) return;

  // Painel global — somente o dono global.
  if (command === "painel" && args[0]?.toLowerCase() === "geral") {
    return openOwnerPanel(message);
  }

  // Ativação de KEY.
  if (command === "usar" && args[0]?.toLowerCase() === "key") {
    return processUseKey(message, args.slice(1));
  }

  // Gerenciamento global de KEYs.
  const keyCommands = [
    "criarkey",
    "listarkeys",
    "consultarkey",
    "renovarkey",
    "revogarkey"
  ];

  if (keyCommands.includes(command)) {
    return processKeyCommand(message, [command, ...args]);
  }

  // Salas manuais.
  if (command === "sala" && args[0]?.toLowerCase() === "ap") {
    return processRoomCommand(message, "ap");
  }

  if (command === "sala1") {
    return processRoomCommand(message, "solo");
  }

  if (command === "sala2") {
    return processRoomCommand(message, "duo");
  }

  // Telagem.
  if (command === "ssemu") {
    return processTelagemCommand(message, "emulador");
  }

  if (command === "ssmob") {
    return processTelagemCommand(message, "mobile");
  }

  // BLACK.
  if (command === "black") {
    return processBlackCommand(message, args);
  }

  if (command === "limpo") {
    if (!canManageDiary(message.member, message.guild?.id)) {
      return message.reply("Você não tem autorização.");
    }

    return message.reply(
      `${EMOJIS.check} Finalização registrada.`
    );
  }

  if (command === "diario") {
    if (!message.guild) return;

    const config = getGuildConfig(message.guild.id);

    return message.reply({
      embeds: [diaryPublicEmbed(message.guild.id)],
      components: diaryPublicRows(message.guild.id)
    });
  }
}

// ======================================================
// EVENTO DE MENSAGENS
// ======================================================

client.on(Events.MessageCreate, async message => {
  if (message.author.bot) return;

  try {
    if (message.content.startsWith(PREFIX)) {
      await handlePrefixCommand(message);
      return;
    }

    await processSecurity(message);

  } catch (error) {
    console.error("Erro no evento MessageCreate:", error);

    if (message.channel?.isTextBased()) {
      await message.reply(
        "Ocorreu um erro ao processar essa mensagem."
      ).catch(() => {});
    }
  }
});

// ======================================================
// EVENTO DE INTERAÇÕES
// ======================================================

client.on(Events.InteractionCreate, async interaction => {
  try {

    // Slash command.
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "config") {
        return openConfigPanel(interaction);
      }
    }

    // Botões.
    if (interaction.isButton()) {
      const id = interaction.customId;

      if (id.startsWith("owner_")) {
        return handleOwnerButton(interaction);
      }

      if (id === "config_back") {
        if (!canManageGuild(interaction.member, interaction.guildId)) {
          return replyPrivate(interaction, "Você não tem autorização.");
        }

        return interaction.update({
          embeds: [configMainEmbed(interaction.guild)],
          components: configMainRows()
        });
      }

      if (id === "room_profiles") {
        return handleRoomProfiles(interaction);
      }

      if (id === "appearance_edit") {
        if (!canManageGuild(interaction.member, interaction.guildId)) {
          return replyPrivate(interaction, "Você não tem autorização.");
        }

        return interaction.showModal(appearanceModal());
      }

      if (id.startsWith("diary_toggle:")) {
        return handleDiaryToggle(
          interaction,
          id.split(":")[1]
        );
      }

      if (id.startsWith("registration_approve:")) {
        return handleRegistrationReview(
          interaction,
          "approve",
          id.split(":")[1]
        );
      }

      if (id.startsWith("registration_reject:")) {
        return handleRegistrationReview(
          interaction,
          "reject",
          id.split(":")[1]
        );
      }
    }

    // Menus de seleção.
    if (interaction.isStringSelectMenu()) {
      const id = interaction.customId;

      if (id === "config_section") {
        return handleConfigSection(interaction);
      }

      if (id === "owner_action") {
        return handleOwnerAction(interaction);
      }

      if (id === "diary_manage_select") {
        if (!canManageGuild(interaction.member, interaction.guildId)) {
          return replyPrivate(interaction, "Você não tem autorização.");
        }

        if (interaction.values[0] === "create") {
          return interaction.showModal(createDiaryModal());
        }

        if (interaction.values[0] === "list") {
          return handleDiaryList(interaction);
        }
      }

      if (id === "public_diary_select") {
        return handlePublicDiarySelect(interaction);
      }

      if (id === "security_toggle") {
        return handleSecurityToggle(interaction);
      }
    }

    // Menus de canais.
    if (interaction.isChannelSelectMenu()) {
      if (interaction.customId.startsWith("config_channel_")) {
        return handleConfigChannel(interaction);
      }
    }

    // Menus de cargos.
    if (interaction.isRoleSelectMenu()) {
      if (interaction.customId.startsWith("config_role_")) {
        return handleConfigRole(interaction);
      }
    }

    // Modais.
    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith("owner_") ||
          interaction.customId === "appearance_modal" ||
          interaction.customId === "diary_create_modal") {
        return handleOwnerModal(interaction);
      }
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    if (interaction.isRepliable()) {
      await replyPrivate(
        interaction,
        "Ocorreu um erro ao executar essa ação."
      ).catch(() => {});
    }
  }
});

// ======================================================
// REGISTRO DO COMANDO /CONFIG
// ======================================================

async function registerSlashCommands() {
  if (!client.application) return;

  await client.application.commands.set([
    {
      name: "config",
      description: "Abrir o painel de configuração do servidor"
    }
  ]);

  console.log("Comando /config registrado.");
}

// ======================================================
// EVENTOS DE SERVIDOR
// ======================================================

client.on(Events.GuildCreate, guild => {
  const data = getData();

  data.statistics.guildsJoined++;
  saveData(data);

  getGuildConfig(guild.id);

  addLog(
    "GUILD_JOIN",
    `Bot entrou em ${guild.name}`,
    guild.id
  );
});

client.on(Events.GuildDelete, guild => {
  const data = getData();

  data.statistics.guildsLeft++;
  saveData(data);

  addLog(
    "GUILD_LEAVE",
    `Bot saiu de ${guild.id}`,
    guild.id
  );
});

// ======================================================
// INICIALIZAÇÃO
// ======================================================

client.once(Events.ClientReady, async readyClient => {
  console.log("--------------------------------");
  console.log(`${BOT_NAME} iniciado!`);
  console.log(`Usuário: ${readyClient.user.tag}`);
  console.log(`Servidores: ${readyClient.guilds.cache.size}`);
  console.log(`Versão: ${BOT_VERSION}`);
  console.log("--------------------------------");

  try {
    await registerSlashCommands();
  } catch (error) {
    console.error("Erro registrando /config:", error);
  }

  const data = getData();

  if (!data.createdAt) {
    data.createdAt = new Date().toISOString();
    saveData(data);
  }
});

// ======================================================
// TRATAMENTO DE ERROS
// ======================================================

process.on("unhandledRejection", error => {
  console.error("Promise rejeitada:", error);
});

process.on("uncaughtException", error => {
  console.error("Erro não tratado:", error);
});

// ======================================================
// LOGIN
// ======================================================

if (!TOKEN) {
  console.error(
    "ERRO: configure DISCORD_TOKEN nas variáveis da hospedagem."
  );
} else {
  client.login(TOKEN).catch(error => {
    console.error("Não foi possível conectar o bot:", error);
  });
}

// ======================================================
// FIM DO INDEX.JS
// ======================================================
