// ============================================
// ZYPhor DIÁRIOS
// INDEX.JS — PARTE 1/4
// ============================================

const {
  Client,
  GatewayIntentBits,
  Partials,
  PermissionsBitField,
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
  TextInputStyle,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  Events
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// ============================================
// CONFIGURAÇÕES
// ============================================

const OWNER_ID = "1533306874513068093";

const PREFIX = "!";

const TOKEN = process.env.DISCORD_TOKEN;

if (!TOKEN) {
  throw new Error("DISCORD_TOKEN não foi configurado na hospedagem.");
}

// ============================================
// CLIENT
// ============================================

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
    Partials.User
  ]
});

// ============================================
// ARQUIVOS JSON
// ============================================

const FILES = {
  data: "./data.json",
  keys: "./keys.json",
  guilds: "./guilds.json",
  diaries: "./diaries.json",
  players: "./players.json",
  rooms: "./rooms.json",
  blacklist: "./blacklist.json",
  logs: "./logs.json"
};

function ensureFile(file, defaultValue = {}) {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(
      file,
      JSON.stringify(defaultValue, null, 2)
    );
  }
}

for (const file of Object.values(FILES)) {
  ensureFile(file);
}

// ============================================
// LEITURA E SALVAMENTO
// ============================================

function readJSON(file) {
  try {
    return JSON.parse(
      fs.readFileSync(file, "utf8")
    );
  } catch (error) {
    console.error("Erro lendo:", file, error);
    return {};
  }
}

function saveJSON(file, data) {
  fs.writeFileSync(
    file,
    JSON.stringify(data, null, 2)
  );
}

const db = {
  data: readJSON(FILES.data),
  keys: readJSON(FILES.keys),
  guilds: readJSON(FILES.guilds),
  diaries: readJSON(FILES.diaries),
  players: readJSON(FILES.players),
  rooms: readJSON(FILES.rooms),
  blacklist: readJSON(FILES.blacklist),
  logs: readJSON(FILES.logs)
};

function saveDatabase(name) {
  saveJSON(FILES[name], db[name]);
}

// ============================================
// EMOJIS PERSONALIZADOS
// ============================================

const EMOJIS = {
  adicionar: "<:adicionar:1578850756088430622>",
  back: "<:back:1578850757866823681>",
  check: "<:check:1578850759678885898>",
  clock: "<:clock:1578850761398423653>",
  comentarios: "<:comentarios:1578850763357036735>",
  config: "<:config:1578850765643055134>",
  controle: "<:controle:1578850767543209995>",
  copy: "<:copy:1578850771292659874>",
  copiar: "<:copiar:1578850769564609995>",
  lixo: "<:lixo:1578850770000000000>"
};

// ============================================
// UTILITÁRIOS
// ============================================

function createId(length = 12) {
  return crypto
    .randomBytes(length)
    .toString("hex")
    .slice(0, length)
    .toUpperCase();
}

function createKeyCode() {
  return [
    "ZYP",
    createId(4),
    createId(4),
    createId(4)
  ].join("-");
}

function now() {
  return Date.now();
}

function isOwner(userId) {
  return userId === OWNER_ID;
}

function formatDate(timestamp) {
  if (!timestamp) return "Não definido";

  return new Date(timestamp).toLocaleString("pt-BR");
}

function createText(text) {
  return new TextDisplayBuilder()
    .setContent(text);
}

function createSeparator() {
  return new SeparatorBuilder();
}

// ============================================
// COMPONENTS V2
// ============================================

function createPanel(title, description) {
  return new ContainerBuilder()
    .addTextDisplayComponents(
      createText(`# ${title}`)
    )
    .addSeparatorComponents(
      createSeparator()
    )
    .addTextDisplayComponents(
      createText(description)
    );
}

function createButton(
  label,
  customId,
  style = ButtonStyle.Secondary,
  emoji
) {
  const button = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style);

  if (emoji) {
    button.setEmoji(emoji);
  }

  return button;
}

async function sendV2(interaction, container, rows = []) {
  return interaction.reply({
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    components: [
      container,
      ...rows
    ]
  });
}

async function updateV2(interaction, container, rows = []) {
  return interaction.update({
    flags: MessageFlags.IsComponentsV2,
    components: [
      container,
      ...rows
    ]
  });
}

// ============================================
// CONFIGURAÇÃO POR SERVIDOR
// ============================================

function getGuildConfig(guildId) {
  if (!db.guilds[guildId]) {
    db.guilds[guildId] = {
      active: true,
      keyCode: null,

      channels: {
        diary: null,
        logs: null,
        registrations: null,
        rooms: null,
        blacklist: null
      },

      roles: {
        admin: null,
        staff: null,
        player: null
      },

      security: {
        antiLink: false,
        antiFlood: false,
        antiSpam: false
      },

      appearance: {
        color: "#202020",
        image: null
      }
    };

    saveDatabase("guilds");
  }

  return db.guilds[guildId];
}

function updateGuildConfig(guildId, callback) {
  const config = getGuildConfig(guildId);

  callback(config);

  saveDatabase("guilds");

  return config;
}

// ============================================
// SISTEMA DE LOG
// ============================================

function addLog(type, details, guildId = null) {
  db.logs.entries ??= [];

  db.logs.entries.unshift({
    id: createId(),
    type,
    details,
    guildId,
    date: now()
  });

  db.logs.entries = db.logs.entries.slice(0, 500);

  saveDatabase("logs");
}

// ============================================
// PERMISSÕES
// ============================================

function canManageGuild(member) {
  if (!member) return false;

  return (
    member.permissions.has(
      PermissionsBitField.Flags.Administrator
    ) ||
    member.permissions.has(
      PermissionsBitField.Flags.ManageGuild
    )
  );
}

function canManageDiary(member, guildId) {
  if (!member) return false;

  const config = getGuildConfig(guildId);

  if (canManageGuild(member)) return true;

  if (
    config.roles.admin &&
    member.roles.cache.has(config.roles.admin)
  ) {
    return true;
  }

  if (
    config.roles.staff &&
    member.roles.cache.has(config.roles.staff)
  ) {
    return true;
  }

  return false;
}

// ============================================
// FIM DA PARTE 1
// CONTINUA NA PARTE 2
// ============================================// ============================================
// ZYPhor DIÁRIOS
// INDEX.JS — PARTE 2/4
// SISTEMA DE KEYS E LICENÇAS
// ============================================

// ============================================
// LOCALIZAR KEY
// ============================================

function findKey(code) {
  if (!code) return null;

  const normalized = code.trim().toUpperCase();

  return Object.values(db.keys).find(
    key => key.code === normalized
  ) || null;
}

// ============================================
// VERIFICAR VALIDADE
// ============================================

function isKeyValid(key) {
  if (!key) return false;

  if (key.status !== "active") return false;

  if (!key.expiresAt) return false;

  if (key.expiresAt <= now()) return false;

  return true;
}

// ============================================
// VERIFICAR LICENÇA DO SERVIDOR
// ============================================

function getGuildLicense(guildId) {
  const config = getGuildConfig(guildId);

  if (!config.keyCode) return null;

  const key = findKey(config.keyCode);

  if (!key) return null;

  if (!isKeyValid(key)) return null;

  if (key.guildId !== guildId) return null;

  return key;
}

function hasActiveLicense(guildId) {
  return Boolean(getGuildLicense(guildId));
}

// ============================================
// CRIAR KEY
// ============================================

function generateKey({
  days = 30,
  ownerId = null,
  note = "Sem observação"
} = {}) {
  const code = createKeyCode();

  const key = {
    id: createId(16),
    code,

    status: "inactive",

    ownerId,

    guildId: null,

    createdAt: now(),

    activatedAt: null,

    expiresAt: null,

    durationDays: days,

    transferCount: 0,

    lastTransferAt: null,

    note
  };

  db.keys[key.id] = key;

  saveDatabase("keys");

  addLog(
    "KEY_CREATED",
    `KEY ${code} criada.`
  );

  return key;
}

// ============================================
// ATIVAR KEY
// ============================================

function activateLicense(code, guildId, userId) {
  const key = findKey(code);

  if (!key) {
    return {
      success: false,
      message: "KEY não encontrada."
    };
  }

  if (key.status === "revoked") {
    return {
      success: false,
      message: "Esta KEY foi revogada."
    };
  }

  if (key.status === "active" && !isKeyValid(key)) {
    return {
      success: false,
      message: "Esta KEY está expirada."
    };
  }

  if (key.status === "active" && key.guildId !== guildId) {
    return {
      success: false,
      message: "Esta KEY já está vinculada a outro servidor. Solicite uma transferência pelo painel."
    };
  }

  if (key.status === "active" && key.guildId === guildId) {
    return {
      success: true,
      message: "Esta KEY já está ativa neste servidor.",
      key
    };
  }

  const config = getGuildConfig(guildId);

  if (config.keyCode && config.keyCode !== key.code) {
    return {
      success: false,
      message: "Este servidor já possui outra KEY vinculada."
    };
  }

  key.status = "active";

  key.guildId = guildId;

  key.ownerId = key.ownerId || userId;

  key.activatedAt = now();

  key.expiresAt =
    now() + (key.durationDays * 24 * 60 * 60 * 1000);

  config.keyCode = key.code;

  saveDatabase("keys");
  saveDatabase("guilds");

  addLog(
    "KEY_ACTIVATED",
    `KEY ${key.code} ativada no servidor ${guildId}.`,
    guildId
  );

  return {
    success: true,
    message: "KEY ativada com sucesso!",
    key
  };
}

// ============================================
// TRANSFERIR KEY
// ============================================

function transferLicense(code, oldGuildId, newGuildId, userId) {
  const key = findKey(code);

  if (!key) {
    return {
      success: false,
      message: "KEY não encontrada."
    };
  }

  if (!isKeyValid(key)) {
    return {
      success: false,
      message: "A KEY está expirada, revogada ou inválida."
    };
  }

  if (key.guildId !== oldGuildId) {
    return {
      success: false,
      message: "A KEY não pertence ao servidor de origem."
    };
  }

  if (oldGuildId === newGuildId) {
    return {
      success: false,
      message: "A KEY já está neste servidor."
    };
  }

  const oldConfig = getGuildConfig(oldGuildId);
  const newConfig = getGuildConfig(newGuildId);

  if (newConfig.keyCode) {
    return {
      success: false,
      message: "O novo servidor já possui uma KEY vinculada."
    };
  }

  // Remove o vínculo anterior.
  oldConfig.keyCode = null;

  // Cria o novo vínculo.
  newConfig.keyCode = key.code;

  key.guildId = newGuildId;

  key.transferCount =
    (key.transferCount || 0) + 1;

  key.lastTransferAt = now();

  saveDatabase("keys");
  saveDatabase("guilds");

  addLog(
    "KEY_TRANSFERRED",
    `KEY ${key.code} transferida de ${oldGuildId} para ${newGuildId} por ${userId}.`,
    newGuildId
  );

  return {
    success: true,
    message: "KEY transferida com sucesso!",
    key
  };
}

// ============================================
// REVOGAR KEY
// ============================================

function revokeKey(code, reason = "Sem motivo informado") {
  const key = findKey(code);

  if (!key) {
    return {
      success: false,
      message: "KEY não encontrada."
    };
  }

  const oldGuildId = key.guildId;

  key.status = "revoked";

  key.revokedAt = now();

  key.revokeReason = reason;

  if (oldGuildId) {
    const config = getGuildConfig(oldGuildId);

    if (config.keyCode === key.code) {
      config.keyCode = null;
    }

    saveDatabase("guilds");
  }

  saveDatabase("keys");

  addLog(
    "KEY_REVOKED",
    `KEY ${key.code} revogada. Motivo: ${reason}`,
    oldGuildId
  );

  return {
    success: true,
    message: "KEY revogada com sucesso.",
    key
  };
}

// ============================================
// RENOVAR KEY
// ============================================

function renewKey(code, days = 30) {
  const key = findKey(code);

  if (!key) {
    return {
      success: false,
      message: "KEY não encontrada."
    };
  }

  if (key.status === "revoked") {
    return {
      success: false,
      message: "Não é possível renovar uma KEY revogada."
    };
  }

  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    return {
      success: false,
      message: "Informe um período válido entre 1 e 3650 dias."
    };
  }

  const base = Math.max(
    key.expiresAt || 0,
    now()
  );

  key.expiresAt =
    base + (days * 24 * 60 * 60 * 1000);

  key.status = key.guildId ? "active" : "inactive";

  saveDatabase("keys");

  addLog(
    "KEY_RENEWED",
    `KEY ${key.code} renovada por ${days} dias.`,
    key.guildId
  );

  return {
    success: true,
    message: "KEY renovada com sucesso!",
    key
  };
}

// ============================================
// PAINEL DE KEY
// ============================================

function createKeyPanel() {
  const total = Object.keys(db.keys).length;

  const active = Object.values(db.keys)
    .filter(key => isKeyValid(key)).length;

  const inactive = Object.values(db.keys)
    .filter(key => key.status === "inactive").length;

  const revoked = Object.values(db.keys)
    .filter(key => key.status === "revoked").length;

  return createPanel(
    "ZYPhor • Sistema de KEYs",
    [
      `**KEYs cadastradas:** ${total}`,
      `**KEYs ativas:** ${active}`,
      `**KEYs inativas:** ${inactive}`,
      `**KEYs revogadas:** ${revoked}`,
      "",
      "Gerencie as licenças do sistema por aqui."
    ].join("\n")
  );
}

function createKeyPanelRows() {
  return [
    new ActionRowBuilder().addComponents(
      createButton(
        "Criar KEY",
        "key_create",
        ButtonStyle.Secondary
      ),

      createButton(
        "Listar KEYs",
        "key_list",
        ButtonStyle.Secondary
      ),

      createButton(
        "Atualizar",
        "key_refresh",
        ButtonStyle.Secondary
      )
    )
  ];
}

// ============================================
// MODAL PARA CRIAR KEY
// ============================================

function createKeyModal() {
  const modal = new ModalBuilder()
    .setCustomId("key_create_modal")
    .setTitle("Criar nova KEY");

  const days = new TextInputBuilder()
    .setCustomId("days")
    .setLabel("Validade em dias")
    .setPlaceholder("Exemplo: 30")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(4);

  const note = new TextInputBuilder()
    .setCustomId("note")
    .setLabel("Observação")
    .setPlaceholder("Nome do cliente ou observação")
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(100);

  modal.addComponents(
    new ActionRowBuilder().addComponents(days),
    new ActionRowBuilder().addComponents(note)
  );

  return modal;
}

// ============================================
// LISTAR KEYS
// ============================================

function buildKeyList() {
  const keys = Object.values(db.keys);

  if (!keys.length) {
    return "Nenhuma KEY cadastrada.";
  }

  return keys.slice(0, 20).map((key, index) => {
    const status = isKeyValid(key)
      ? "Ativa"
      : key.status === "revoked"
        ? "Revogada"
        : key.status === "inactive"
          ? "Inativa"
          : "Expirada";

    return [
      `**${index + 1}. ${key.code}**`,
      `Status: ${status}`,
      `Servidor: ${key.guildId || "Não vinculado"}`,
      `Validade: ${formatDate(key.expiresAt)}`,
      `Transferências: ${key.transferCount || 0}`
    ].join("\n");
  }).join("\n\n");
}

// ============================================
// COMANDO USAR KEY
// ============================================

async function processUseKey(message, args) {
  if (!message.guild) return;

  const code = args[0];

  if (!code) {
    return message.reply(
      "Informe sua KEY. Exemplo: `!usar key ZYP-XXXX-XXXX-XXXX`"
    );
  }

  const result = activateLicense(
    code,
    message.guild.id,
    message.author.id
  );

  if (!result.success) {
    return message.reply(
      `Não foi possível ativar: ${result.message}`
    );
  }

  return message.reply(
    [
      "## KEY ativada!",
      "",
      `Servidor: **${message.guild.name}**`,
      `Validade: **${formatDate(result.key.expiresAt)}**`,
      "",
      "Agora você pode utilizar o `/config`."
    ].join("\n")
  );
}

// ============================================
// COMANDO TRANSFERIR KEY
// ============================================

async function processTransferKey(message, args) {
  if (!message.guild) return;

  const code = args[0];

  const newGuildId = args[1];

  if (!code || !newGuildId) {
    return message.reply(
      "Uso: `!transferirkey KEY ID_DO_NOVO_SERVIDOR`"
    );
  }

  const result = transferLicense(
    code,
    message.guild.id,
    newGuildId,
    message.author.id
  );

  if (!result.success) {
    return message.reply(
      `Transferência recusada: ${result.message}`
    );
  }

  return message.reply(
    [
      "## Transferência concluída!",
      "",
      `Novo servidor: **${newGuildId}**`,
      `KEY: **${result.key.code}**`,
      `Validade restante até: **${formatDate(result.key.expiresAt)}**`
    ].join("\n")
  );
}

// ============================================
// FIM DA PARTE 2
// CONTINUA NA PARTE 3
// ============================================// ============================================
// ZYPhor DIÁRIOS
// INDEX.JS — PARTE 3/4
// CONFIGURAÇÃO E SISTEMAS
// ============================================

// ============================================
// VERIFICAR ACESSO AO CONFIG
// ============================================

function canUseConfig(guildId, member) {
  if (!guildId || !member) return false;

  if (!hasActiveLicense(guildId)) return false;

  return canManageGuild(member) ||
    canManageDiary(member, guildId);
}

// ============================================
// PAINEL PRINCIPAL /CONFIG
// ============================================

function configMainPanel(guildId) {
  const config = getGuildConfig(guildId);
  const license = getGuildLicense(guildId);

  const container = createPanel(
    "ZYPhor • Configuração",
    [
      "Configure os sistemas do seu servidor.",
      "",
      `**KEY:** ${license ? "Ativa" : "Sem licença"}`,
      `**Validade:** ${license ? formatDate(license.expiresAt) : "Indisponível"}`,
      "",
      "**Selecione uma categoria abaixo para continuar.**"
    ].join("\n")
  );

  return container;
}

function configMainRows() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId("config_category")
    .setPlaceholder("Selecione uma categoria")
    .addOptions(
      {
        label: "Diários",
        value: "diaries",
        description: "Criar e administrar diários"
      },
      {
        label: "Canais",
        value: "channels",
        description: "Configurar canais do servidor"
      },
      {
        label: "Cargos",
        value: "roles",
        description: "Configurar equipe e jogadores"
      },
      {
        label: "Salas",
        value: "rooms",
        description: "Configurar salas e informações"
      },
      {
        label: "Segurança",
        value: "security",
        description: "Anti-link, anti-flood e anti-spam"
      },
      {
        label: "Aparência",
        value: "appearance",
        description: "Personalizar o painel"
      },
      {
        label: "Registros",
        value: "logs",
        description: "Consultar registros do sistema"
      }
    );

  return [
    new ActionRowBuilder().addComponents(menu),
    new ActionRowBuilder().addComponents(
      createButton(
        "Atualizar",
        "config_refresh"
      ),
      createButton(
        "Fechar",
        "config_close"
      )
    )
  ];
}

// ============================================
// ABRIR CONFIG
// ============================================

async function openConfig(interaction) {
  if (!interaction.guild) {
    return interaction.reply({
      content: "Use este painel dentro de um servidor.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (!hasActiveLicense(interaction.guild.id)) {
    return interaction.reply({
      content: "Este servidor não possui uma KEY válida.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (!canUseConfig(interaction.guild.id, interaction.member)) {
    return interaction.reply({
      content: "Você não tem permissão para configurar este servidor.",
      flags: MessageFlags.Ephemeral
    });
  }

  return sendV2(
    interaction,
    configMainPanel(interaction.guild.id),
    configMainRows()
  );
}

// ============================================
// PAINEL DE CATEGORIA
// ============================================

function configCategoryPanel(guildId, category) {
  const config = getGuildConfig(guildId);

  const titles = {
    diaries: "Diários",
    channels: "Canais",
    roles: "Cargos",
    rooms: "Salas",
    security: "Segurança",
    appearance: "Aparência",
    logs: "Registros"
  };

  let description = "";

  if (category === "diaries") {
    description = [
      "**Gerenciamento de diários**",
      "",
      `Diários cadastrados: ${Object.values(db.diaries).filter(d => d.guildId === guildId).length}`,
      "",
      "Use os botões abaixo para criar ou consultar diários."
    ].join("\n");
  }

  if (category === "channels") {
    description = [
      "**Canais configurados**",
      "",
      `Diário: ${config.channels.diary || "Não configurado"}`,
      `Registros: ${config.channels.logs || "Não configurado"}`,
      `Inscrições: ${config.channels.registrations || "Não configurado"}`,
      `Salas: ${config.channels.rooms || "Não configurado"}`,
      `BLACK: ${config.channels.blacklist || "Não configurado"}`
    ].join("\n");
  }

  if (category === "roles") {
    description = [
      "**Cargos configurados**",
      "",
      `Administrador: ${config.roles.admin || "Não configurado"}`,
      `Equipe: ${config.roles.staff || "Não configurado"}`,
      `Jogador: ${config.roles.player || "Não configurado"}`
    ].join("\n");
  }

  if (category === "rooms") {
    description = [
      "**Sistema de salas**",
      "",
      "Configure as informações das salas e consulte os registros."
    ].join("\n");
  }

  if (category === "security") {
    description = [
      "**Proteção do servidor**",
      "",
      `Anti-link: ${config.security.antiLink ? "Ativado" : "Desativado"}`,
      `Anti-flood: ${config.security.antiFlood ? "Ativado" : "Desativado"}`,
      `Anti-spam: ${config.security.antiSpam ? "Ativado" : "Desativado"}`
    ].join("\n");
  }

  if (category === "appearance") {
    description = [
      "**Personalização**",
      "",
      `Cor: ${config.appearance.color}`,
      `Imagem: ${config.appearance.image || "Não configurada"}`
    ].join("\n");
  }

  if (category === "logs") {
    description = [
      "**Registros recentes**",
      "",
      "Consulte as últimas atividades registradas pelo bot."
    ].join("\n");
  }

  return createPanel(
    `ZYPhor • ${titles[category] || "Configuração"}`,
    description
  );
}

function configCategoryRows(category) {
  const rows = [];

  if (category === "diaries") {
    rows.push(
      new ActionRowBuilder().addComponents(
        createButton("Criar diário", "diary_create"),
        createButton("Listar diários", "diary_list")
      )
    );
  }

  if (category === "channels") {
    const menu = new ChannelSelectMenuBuilder()
      .setCustomId("config_channel_select")
      .setPlaceholder("Selecione o canal")
      .setMinValues(1)
      .setMaxValues(1);

    rows.push(
      new ActionRowBuilder().addComponents(menu)
    );

    const channelType = new StringSelectMenuBuilder()
      .setCustomId("config_channel_type")
      .setPlaceholder("Tipo de canal")
      .addOptions(
        { label: "Diário", value: "diary" },
        { label: "Registros", value: "logs" },
        { label: "Inscrições", value: "registrations" },
        { label: "Salas", value: "rooms" },
        { label: "BLACK", value: "blacklist" }
      );

    rows.push(
      new ActionRowBuilder().addComponents(channelType)
    );
  }

  if (category === "roles") {
    const menu = new RoleSelectMenuBuilder()
      .setCustomId("config_role_select")
      .setPlaceholder("Selecione o cargo")
      .setMinValues(1)
      .setMaxValues(1);

    rows.push(
      new ActionRowBuilder().addComponents(menu)
    );

    const roleType = new StringSelectMenuBuilder()
      .setCustomId("config_role_type")
      .setPlaceholder("Tipo de cargo")
      .addOptions(
        { label: "Administrador", value: "admin" },
        { label: "Equipe", value: "staff" },
        { label: "Jogador", value: "player" }
      );

    rows.push(
      new ActionRowBuilder().addComponents(roleType)
    );
  }

  if (category === "rooms") {
    rows.push(
      new ActionRowBuilder().addComponents(
        createButton("Consultar salas", "room_list")
      )
    );
  }

  if (category === "security") {
    rows.push(
      new ActionRowBuilder().addComponents(
        createButton("Anti-link", "security_link"),
        createButton("Anti-flood", "security_flood"),
        createButton("Anti-spam", "security_spam")
      )
    );
  }

  if (category === "appearance") {
    rows.push(
      new ActionRowBuilder().addComponents(
        createButton("Editar aparência", "appearance_edit")
      )
    );
  }

  if (category === "logs") {
    rows.push(
      new ActionRowBuilder().addComponents(
        createButton("Atualizar registros", "logs_refresh")
      )
    );
  }

  rows.push(
    new ActionRowBuilder().addComponents(
      createButton("Voltar", "config_back")
    )
  );

  return rows;
}

// ============================================
// CRIAR DIÁRIO
// ============================================

function createDiary({
  guildId,
  name,
  description,
  capacity,
  creatorId
}) {
  const id = createId(8);

  const diary = {
    id,
    guildId,
    name,
    description,
    capacity,
    creatorId,
    status: "open",
    players: [],
    createdAt: now()
  };

  db.diaries[id] = diary;

  saveDatabase("diaries");

  addLog(
    "DIARY_CREATED",
    `Diário ${name} criado.`,
    guildId
  );

  return diary;
}

// ============================================
// MODAL DE DIÁRIO
// ============================================

function createDiaryModal() {
  const modal = new ModalBuilder()
    .setCustomId("diary_create_modal")
    .setTitle("Criar diário");

  const name = new TextInputBuilder()
    .setCustomId("name")
    .setLabel("Nome do diário")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(50);

  const description = new TextInputBuilder()
    .setCustomId("description")
    .setLabel("Descrição")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(500);

  const capacity = new TextInputBuilder()
    .setCustomId("capacity")
    .setLabel("Limite de jogadores")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(3);

  modal.addComponents(
    new ActionRowBuilder().addComponents(name),
    new ActionRowBuilder().addComponents(description),
    new ActionRowBuilder().addComponents(capacity)
  );

  return modal;
}

// ============================================
// PAINEL PÚBLICO DO DIÁRIO
// ============================================

function diaryPublicPanel(diary) {
  return createPanel(
    `Diário • ${diary.name}`,
    [
      diary.description,
      "",
      `**Vagas:** ${diary.players.length}/${diary.capacity}`,
      `**Status:** ${diary.status === "open" ? "Aberto" : "Fechado"}`,
      "",
      "Clique abaixo para solicitar sua inscrição gratuita."
    ].join("\n")
  );
}

function diaryPublicRows(diaryId) {
  return [
    new ActionRowBuilder().addComponents(
      createButton(
        "Inscrever-se",
        `diary_join_${diaryId}`
      )
    )
  ];
}

// ============================================
// INSCRIÇÃO GRATUITA
// ============================================

async function registerPlayer(interaction, diaryId) {
  const diary = db.diaries[diaryId];

  if (!diary) {
    return interaction.reply({
      content: "Diário não encontrado.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (diary.status !== "open") {
    return interaction.reply({
      content: "As inscrições estão fechadas.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (diary.players.includes(interaction.user.id)) {
    return interaction.reply({
      content: "Você já está inscrito.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (diary.players.length >= diary.capacity) {
    return interaction.reply({
      content: "Não existem mais vagas disponíveis.",
      flags: MessageFlags.Ephemeral
    });
  }

  diary.players.push(interaction.user.id);

  db.players[interaction.user.id] ??= [];

  db.players[interaction.user.id].push({
    diaryId,
    guildId: diary.guildId,
    date: now(),
    status: "pending"
  });

  saveDatabase("diaries");
  saveDatabase("players");

  addLog(
    "PLAYER_REGISTERED",
    `${interaction.user.tag} solicitou inscrição no diário ${diary.name}.`,
    diary.guildId
  );

  return interaction.reply({
    content: "Sua solicitação de inscrição foi registrada para análise da equipe.",
    flags: MessageFlags.Ephemeral
  });
}

// ============================================
// PUBLICAR DIÁRIO
// ============================================

async function publishDiary(channel, diary) {
  return channel.send({
    flags: MessageFlags.IsComponentsV2,
    components: [
      diaryPublicPanel(diary),
      ...diaryPublicRows(diary.id)
    ]
  });
}

// ============================================
// SISTEMA DE SALAS
// ============================================

function createRoom({
  guildId,
  name,
  mode,
  creatorId
}) {
  const id = createId(8);

  db.rooms[id] = {
    id,
    guildId,
    name,
    mode,
    creatorId,
    roomId: null,
    password: null,
    status: "waiting",
    createdAt: now()
  };

  saveDatabase("rooms");

  return db.rooms[id];
}

function listGuildRooms(guildId) {
  return Object.values(db.rooms)
    .filter(room => room.guildId === guildId);
}

// ============================================
// MODAL DE SALA
// ============================================

function roomCreateModal() {
  const modal = new ModalBuilder()
    .setCustomId("room_create_modal")
    .setTitle("Criar sala");

  const name = new TextInputBuilder()
    .setCustomId("name")
    .setLabel("Nome da sala")
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const mode = new TextInputBuilder()
    .setCustomId("mode")
    .setLabel("Modo da sala")
    .setPlaceholder("Exemplo: Personalizada")
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(name),
    new ActionRowBuilder().addComponents(mode)
  );

  return modal;
}

// ============================================
// SISTEMA BLACK
// ============================================

function createBlackRecord({
  guildId,
  ffId,
  discordId,
  reason,
  moderatorId
}) {
  const id = createId(8);

  db.blacklist[id] = {
    id,
    guildId,
    ffId,
    discordId,
    reason,
    moderatorId,
    createdAt: now(),
    status: "active"
  };

  saveDatabase("blacklist");

  addLog(
    "BLACK_RECORD_CREATED",
    `Registro BLACK criado para ${ffId}.`,
    guildId
  );

  return db.blacklist[id];
}

// ============================================
// SEGURANÇA BÁSICA
// ============================================

const messageCooldowns = new Map();

function checkFlood(message) {
  const key = `${message.guild.id}:${message.author.id}`;

  const current = now();

  const previous = messageCooldowns.get(key) || 0;

  if (current - previous < 1200) {
    return true;
  }

  messageCooldowns.set(key, current);

  return false;
}

function containsInvite(text) {
  return /(discord\.gg\/|discord\.com\/invite\/)/i.test(text);
}

async function processSecurity(message) {
  if (!message.guild || message.author.bot) return;

  const config = getGuildConfig(message.guild.id);

  if (canManageDiary(message.member, message.guild.id)) {
    return;
  }

  if (config.security.antiLink && containsInvite(message.content)) {
    await message.delete().catch(() => null);

    addLog(
      "ANTI_LINK",
      `Link removido de ${message.author.tag}.`,
      message.guild.id
    );

    return;
  }

  if (config.security.antiFlood && checkFlood(message)) {
    await message.delete().catch(() => null);

    addLog(
      "ANTI_FLOOD",
      `Flood detectado de ${message.author.tag}.`,
      message.guild.id
    );

    return;
  }
}

// ============================================
// FIM DA PARTE 3
// CONTINUA NA PARTE 4
// ============================================// ============================================
// ZYPhor DIÁRIOS
// INDEX.JS — PARTE 4/4
// COMANDOS E INTERAÇÕES
// ============================================

const pendingSelections = new Map();

// ============================================
// PAINEL GLOBAL DO OWNER
// ============================================

function ownerPanel() {
  const container = createPanel(
    "ZYPhor • Painel Global",
    [
      "**Central de gerenciamento do bot**",
      "",
      `KEYs cadastradas: ${Object.keys(db.keys).length}`,
      `Servidores conectados: ${client.guilds.cache.size}`,
      `Diários cadastrados: ${Object.keys(db.diaries).length}`,
      "",
      "Selecione uma ação abaixo."
    ].join("\n")
  );

  return container;
}

function ownerPanelRows() {
  return [
    new ActionRowBuilder().addComponents(
      createButton("KEYs", "owner_keys"),
      createButton("Servidores", "owner_servers"),
      createButton("Registros", "owner_logs")
    ),
    new ActionRowBuilder().addComponents(
      createButton("Atualizar", "owner_refresh"),
      createButton("Fechar", "owner_close")
    )
  ];
}

async function openOwnerPanel(message) {
  if (!isOwner(message.author.id)) {
    return message.reply("Você não tem autorização para usar este painel.");
  }

  return message.reply({
    flags: MessageFlags.IsComponentsV2,
    components: [
      ownerPanel(),
      ...ownerPanelRows()
    ]
  });
}

// ============================================
// PAINEL DE SERVIDORES
// ============================================

function ownerServersPanel() {
  const servers = [...client.guilds.cache.values()]
    .slice(0, 15);

  const lines = servers.map((guild, index) => {
    const license = getGuildLicense(guild.id);

    return [
      `**${index + 1}. ${guild.name}**`,
      `ID: ${guild.id}`,
      `KEY: ${license ? "Ativa" : "Sem licença"}`
    ].join("\n");
  });

  return createPanel(
    "ZYPhor • Servidores",
    lines.length
      ? lines.join("\n\n")
      : "Nenhum servidor encontrado."
  );
}

// ============================================
// PAINEL DE REGISTROS
// ============================================

function ownerLogsPanel() {
  const entries = (db.logs.entries || []).slice(0, 12);

  const lines = entries.map(entry => {
    return [
      `**${entry.type}**`,
      entry.details,
      `<t:${Math.floor(entry.date / 1000)}:R>`
    ].join("\n");
  });

  return createPanel(
    "ZYPhor • Registros",
    lines.length
      ? lines.join("\n\n")
      : "Nenhum registro encontrado."
  );
}

// ============================================
// LISTA DE DIÁRIOS
// ============================================

function diaryListPanel(guildId) {
  const diaries = Object.values(db.diaries)
    .filter(diary => diary.guildId === guildId);

  const lines = diaries.map(diary => {
    return [
      `**${diary.name}**`,
      `ID: ${diary.id}`,
      `Vagas: ${diary.players.length}/${diary.capacity}`,
      `Status: ${diary.status}`
    ].join("\n");
  });

  return createPanel(
    "ZYPhor • Diários",
    lines.length
      ? lines.join("\n\n")
      : "Nenhum diário criado."
  );
}

// ============================================
// APARÊNCIA
// ============================================

function appearanceModal() {
  const modal = new ModalBuilder()
    .setCustomId("appearance_modal")
    .setTitle("Editar aparência");

  const color = new TextInputBuilder()
    .setCustomId("color")
    .setLabel("Cor hexadecimal")
    .setPlaceholder("#202020")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(7);

  const image = new TextInputBuilder()
    .setCustomId("image")
    .setLabel("URL da imagem (opcional)")
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(300);

  modal.addComponents(
    new ActionRowBuilder().addComponents(color),
    new ActionRowBuilder().addComponents(image)
  );

  return modal;
}

// ============================================
// VERIFICAR INTERAÇÕES DE CONFIG
// ============================================

function checkConfigInteraction(interaction) {
  if (!interaction.guild) return false;

  if (!hasActiveLicense(interaction.guild.id)) {
    return false;
  }

  return canUseConfig(
    interaction.guild.id,
    interaction.member
  );
}

// ============================================
// INTERAÇÕES DE BOTÕES
// ============================================

async function handleButton(interaction) {
  const id = interaction.customId;

  // OWNER
  if (id.startsWith("owner_") || id.startsWith("key_")) {
    if (!isOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Você não tem autorização para isso.",
        flags: MessageFlags.Ephemeral
      });
    }
  }

  if (id === "owner_refresh") {
    return updateV2(
      interaction,
      ownerPanel(),
      ownerPanelRows()
    );
  }

  if (id === "owner_close") {
    return interaction.update({
      content: "Painel fechado.",
      components: [],
      embeds: [],
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "owner_keys") {
    return updateV2(
      interaction,
      createKeyPanel(),
      [
        ...createKeyPanelRows(),
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "owner_back")
        )
      ]
    );
  }

  if (id === "owner_servers") {
    return updateV2(
      interaction,
      ownerServersPanel(),
      [
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "owner_back")
        )
      ]
    );
  }

  if (id === "owner_logs") {
    return updateV2(
      interaction,
      ownerLogsPanel(),
      [
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "owner_back")
        )
      ]
    );
  }

  if (id === "owner_back") {
    return updateV2(
      interaction,
      ownerPanel(),
      ownerPanelRows()
    );
  }

  if (id === "key_create") {
    return interaction.showModal(createKeyModal());
  }

  if (id === "key_list") {
    return sendV2(
      interaction,
      createPanel(
        "ZYPhor • Lista de KEYs",
        buildKeyList()
      )
    );
  }

  if (id === "key_refresh") {
    return updateV2(
      interaction,
      createKeyPanel(),
      createKeyPanelRows()
    );
  }

  // CONFIG DO SERVIDOR
  if (id.startsWith("config_") ||
      id.startsWith("diary_") ||
      id.startsWith("room_") ||
      id.startsWith("security_") ||
      id.startsWith("appearance_") ||
      id.startsWith("logs_")) {

    if (!checkConfigInteraction(interaction)) {
      return interaction.reply({
        content: "KEY inválida ou você não tem permissão para configurar este servidor.",
        flags: MessageFlags.Ephemeral
      });
    }
  }

  if (id === "config_refresh" || id === "config_back") {
    return updateV2(
      interaction,
      configMainPanel(interaction.guild.id),
      configMainRows()
    );
  }

  if (id === "config_close") {
    return interaction.update({
      content: "Painel fechado.",
      components: [],
      embeds: [],
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "diary_create") {
    return interaction.showModal(createDiaryModal());
  }

  if (id === "diary_list") {
    return updateV2(
      interaction,
      diaryListPanel(interaction.guild.id),
      [
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "config_back")
        )
      ]
    );
  }

  if (id === "room_list") {
    const rooms = listGuildRooms(interaction.guild.id);

    const description = rooms.length
      ? rooms.map(room =>
          `**${room.name}**\nModo: ${room.mode}\nStatus: ${room.status}`
        ).join("\n\n")
      : "Nenhuma sala cadastrada.";

    return updateV2(
      interaction,
      createPanel("ZYPhor • Salas", description),
      [
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "config_back")
        )
      ]
    );
  }

  if (id === "security_link" ||
      id === "security_flood" ||
      id === "security_spam") {

    const config = getGuildConfig(interaction.guild.id);

    const setting = {
      security_link: "antiLink",
      security_flood: "antiFlood",
      security_spam: "antiSpam"
    }[id];

    config.security[setting] = !config.security[setting];

    saveDatabase("guilds");

    return updateV2(
      interaction,
      configCategoryPanel(interaction.guild.id, "security"),
      configCategoryRows("security")
    );
  }

  if (id === "appearance_edit") {
    return interaction.showModal(appearanceModal());
  }

  if (id === "logs_refresh") {
    return updateV2(
      interaction,
      createPanel(
        "ZYPhor • Registros",
        (db.logs.entries || [])
          .filter(entry => entry.guildId === interaction.guild.id)
          .slice(0, 15)
          .map(entry => `**${entry.type}**\n${entry.details}`)
          .join("\n\n") || "Nenhum registro encontrado."
      ),
      [
        new ActionRowBuilder().addComponents(
          createButton("Voltar", "config_back")
        )
      ]
    );
  }

  // INSCRIÇÃO GRATUITA
  if (id.startsWith("diary_join_")) {
    const diaryId = id.replace("diary_join_", "");

    return registerPlayer(interaction, diaryId);
  }
}

// ============================================
// INTERAÇÕES DE MENUS
// ============================================

async function handleSelect(interaction) {
  const id = interaction.customId;

  if (!interaction.guild) return;

  if (id.startsWith("config_") && !checkConfigInteraction(interaction)) {
    return interaction.reply({
      content: "KEY inválida ou sem permissão.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "config_category") {
    const category = interaction.values[0];

    return updateV2(
      interaction,
      configCategoryPanel(interaction.guild.id, category),
      configCategoryRows(category)
    );
  }

  if (id === "config_channel_select") {
    pendingSelections.set(
      `${interaction.user.id}:channel`,
      interaction.values[0]
    );

    return interaction.reply({
      content: "Canal selecionado. Agora escolha o tipo de canal no menu.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "config_channel_type") {
    const channelId = pendingSelections.get(
      `${interaction.user.id}:channel`
    );

    if (!channelId) {
      return interaction.reply({
        content: "Selecione primeiro o canal.",
        flags: MessageFlags.Ephemeral
      });
    }

    const type = interaction.values[0];

    updateGuildConfig(interaction.guild.id, config => {
      config.channels[type] = channelId;
    });

    pendingSelections.delete(
      `${interaction.user.id}:channel`
    );

    return interaction.reply({
      content: `Canal configurado com sucesso: <#${channelId}>`,
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "config_role_select") {
    pendingSelections.set(
      `${interaction.user.id}:role`,
      interaction.values[0]
    );

    return interaction.reply({
      content: "Cargo selecionado. Agora escolha o tipo de cargo.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (id === "config_role_type") {
    const roleId = pendingSelections.get(
      `${interaction.user.id}:role`
    );

    if (!roleId) {
      return interaction.reply({
        content: "Selecione primeiro o cargo.",
        flags: MessageFlags.Ephemeral
      });
    }

    const type = interaction.values[0];

    updateGuildConfig(interaction.guild.id, config => {
      config.roles[type] = roleId;
    });

    pendingSelections.delete(
      `${interaction.user.id}:role`
    );

    return interaction.reply({
      content: `Cargo configurado com sucesso: <@&${roleId}>`,
      flags: MessageFlags.Ephemeral
    });
  }
}

// ============================================
// INTERAÇÕES DE MODAIS
// ============================================

async function handleModal(interaction) {
  const id = interaction.customId;

  // CRIAR KEY
  if (id === "key_create_modal") {
    if (!isOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Apenas o proprietário pode criar KEYs.",
        flags: MessageFlags.Ephemeral
      });
    }

    const days = Number(
      interaction.fields.getTextInputValue("days")
    );

    const note =
      interaction.fields.getTextInputValue("note") ||
      "Sem observação";

    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      return interaction.reply({
        content: "Informe uma validade entre 1 e 3650 dias.",
        flags: MessageFlags.Ephemeral
      });
    }

    const key = generateKey({
      days,
      ownerId: interaction.user.id,
      note
    });

    return sendV2(
      interaction,
      createPanel(
        "ZYPhor • KEY criada",
        [
          `**Código:** \`${key.code}\``,
          `**Validade:** ${days} dias`,
          `**Observação:** ${note}`,
          "",
          "Guarde o código em local seguro."
        ].join("\n")
      )
    );
  }

  // CRIAR DIÁRIO
  if (id === "diary_create_modal") {
    if (!checkConfigInteraction(interaction)) {
      return interaction.reply({
        content: "Sem licença válida ou permissão.",
        flags: MessageFlags.Ephemeral
      });
    }

    const name = interaction.fields.getTextInputValue("name");
    const description = interaction.fields.getTextInputValue("description");
    const capacity = Number(
      interaction.fields.getTextInputValue("capacity")
    );

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
      return interaction.reply({
        content: "O limite deve ser entre 1 e 500 jogadores.",
        flags: MessageFlags.Ephemeral
      });
    }

    const diary = createDiary({
      guildId: interaction.guild.id,
      name,
      description,
      capacity,
      creatorId: interaction.user.id
    });

    const channelId = getGuildConfig(interaction.guild.id).channels.diary;

    const channel = channelId
      ? await interaction.guild.channels.fetch(channelId).catch(() => null)
      : null;

    if (channel && channel.isTextBased()) {
      await publishDiary(channel, diary);
    }

    return interaction.reply({
      content: channel
        ? `Diário **${name}** criado e publicado em ${channel}.`
        : `Diário **${name}** criado. Configure um canal de diário para publicá-lo.`,
      flags: MessageFlags.Ephemeral
    });
  }

  // CRIAR SALA
  if (id === "room_create_modal") {
    if (!checkConfigInteraction(interaction)) {
      return interaction.reply({
        content: "Sem licença válida ou permissão.",
        flags: MessageFlags.Ephemeral
      });
    }

    const name = interaction.fields.getTextInputValue("name");
    const mode = interaction.fields.getTextInputValue("mode");

    const room = createRoom({
      guildId: interaction.guild.id,
      name,
      mode,
      creatorId: interaction.user.id
    });

    return interaction.reply({
      content: `Sala **${room.name}** cadastrada com sucesso.`,
      flags: MessageFlags.Ephemeral
    });
  }

  // APARÊNCIA
  if (id === "appearance_modal") {
    if (!checkConfigInteraction(interaction)) {
      return interaction.reply({
        content: "Sem licença válida ou permissão.",
        flags: MessageFlags.Ephemeral
      });
    }

    const color = interaction.fields.getTextInputValue("color");
    const image = interaction.fields.getTextInputValue("image");

    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
      return interaction.reply({
        content: "Cor inválida. Use o formato #202020.",
        flags: MessageFlags.Ephemeral
      });
    }

    updateGuildConfig(interaction.guild.id, config => {
      config.appearance.color = color;
      config.appearance.image = image || null;
    });

    return interaction.reply({
      content: "Aparência atualizada.",
      flags: MessageFlags.Ephemeral
    });
  }
}

// ============================================
// COMANDOS POR PREFIXO
// ============================================

async function processPrefixCommand(message) {
  if (message.author.bot) return;

  const content = message.content.trim();

  if (!content.startsWith(PREFIX)) return;

  const args = content.slice(PREFIX.length).trim().split(/\s+/);

  const command = (args.shift() || "").toLowerCase();

  if (command === "painel" && args[0] === "geral") {
    return openOwnerPanel(message);
  }

  if (command === "usar" && args[0]?.toLowerCase() === "key") {
    return processUseKey(message, args.slice(1));
  }

  if (command === "transferirkey") {
    if (!message.guild || !canManageGuild(message.member)) {
      return message.reply("Você precisa ser administrador do servidor de origem.");
    }

    const code = args[0];
    const newGuildId = args[1];

    if (!code || !newGuildId) {
      return message.reply(
        "Uso: `!transferirkey KEY ID_DO_NOVO_SERVIDOR`"
      );
    }

    const newGuild = await client.guilds.fetch(newGuildId).catch(() => null);

    if (!newGuild) {
      return message.reply(
        "O bot precisa estar no servidor de destino para validar a transferência."
      );
    }

    const newMember = await newGuild.members.fetch(message.author.id).catch(() => null);

    if (!newMember || !canManageGuild(newMember)) {
      return message.reply(
        "Você também precisa ser administrador do servidor de destino."
      );
    }

    return processTransferKey(message, args);
  }

  if (command === "criarkey") {
    if (!isOwner(message.author.id)) {
      return message.reply("Comando exclusivo do proprietário.");
    }

    const days = Number(args[0] || 30);

    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      return message.reply("Informe uma validade entre 1 e 3650 dias.");
    }

    const key = generateKey({
      days,
      ownerId: message.author.id
    });

    return message.reply(
      `KEY criada: \`${key.code}\` — ${days} dias.`
    );
  }

  if (command === "listarkeys") {
    if (!isOwner(message.author.id)) {
      return message.reply("Comando exclusivo do proprietário.");
    }

    return message.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [
        createPanel("ZYPhor • KEYs", buildKeyList())
      ]
    });
  }

  if (command === "consultarkey") {
    if (!isOwner(message.author.id)) {
      return message.reply("Comando exclusivo do proprietário.");
    }

    const key = findKey(args[0]);

    if (!key) {
      return message.reply("KEY não encontrada.");
    }

    return message.reply(
      [
        `KEY: ${key.code}`,
        `Status: ${isKeyValid(key) ? "Ativa" : key.status}`,
        `Servidor: ${key.guildId || "Nenhum"}`,
        `Validade: ${formatDate(key.expiresAt)}`,
        `Transferências: ${key.transferCount || 0}`
      ].join("\n")
    );
  }

  if (command === "renovarkey") {
    if (!isOwner(message.author.id)) {
      return message.reply("Comando exclusivo do proprietário.");
    }

    const result = renewKey(args[0], Number(args[1] || 30));

    return message.reply(result.message);
  }

  if (command === "revogarkey") {
    if (!isOwner(message.author.id)) {
      return message.reply("Comando exclusivo do proprietário.");
    }

    const result = revokeKey(
      args[0],
      args.slice(1).join(" ") || "Revogada pelo proprietário"
    );

    return message.reply(result.message);
  }

  if (command === "diario") {
    if (!message.guild) return;

    if (!hasActiveLicense(message.guild.id)) {
      return message.reply("Este servidor não possui uma KEY válida.");
    }

    return message.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [
        diaryListPanel(message.guild.id)
      ]
    });
  }

  if (command === "salas") {
    if (!message.guild) return;

    if (!canUseConfig(message.guild.id, message.member)) {
      return message.reply("Sem licença válida ou permissão.");
    }

    const rooms = listGuildRooms(message.guild.id);

    return message.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [
        createPanel(
          "ZYPhor • Salas",
          rooms.map(room =>
            `**${room.name}** — ${room.mode} — ${room.status}`
          ).join("\n\n") || "Nenhuma sala cadastrada."
        )
      ]
    });
  }

  if (command === "criar" && args[0] === "sala") {
    if (!message.guild || !canUseConfig(message.guild.id, message.member)) {
      return message.reply("Sem licença válida ou permissão.");
    }

    return message.reply({
      content: "Abra `/config`, entre em Salas e utilize o sistema de cadastro."
    });
  }

  if (command === "black") {
    if (!message.guild || !canUseConfig(message.guild.id, message.member)) {
      return message.reply("Sem licença válida ou permissão.");
    }

    const [ffId, discordId, ...reason] = args;

    if (!ffId || !discordId || !reason.length) {
      return message.reply(
        "Uso: `!black FF_ID DISCORD_ID MOTIVO`"
      );
    }

    const record = createBlackRecord({
      guildId: message.guild.id,
      ffId,
      discordId,
      reason: reason.join(" "),
      moderatorId: message.author.id
    });

    return message.reply(
      `Registro BLACK criado. ID: ${record.id}`
    );
  }
}

// ============================================
// EVENTO DE MENSAGENS
// ============================================

client.on(Events.MessageCreate, async message => {
  if (message.author.bot) return;

  try {
    await processSecurity(message);
    await processPrefixCommand(message);
  } catch (error) {
    console.error("Erro no comando:", error);

    if (message.channel.isTextBased()) {
      await message.reply(
        "Ocorreu um erro ao executar o comando."
      ).catch(() => null);
    }
  }
});

// ============================================
// EVENTO DE INTERAÇÕES
// ============================================

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "config") {
        return openConfig(interaction);
      }
    }

    if (interaction.isButton()) {
      return handleButton(interaction);
    }

    if (
      interaction.isStringSelectMenu() ||
      interaction.isChannelSelectMenu() ||
      interaction.isRoleSelectMenu()
    ) {
      return handleSelect(interaction);
    }

    if (interaction.isModalSubmit()) {
      return handleModal(interaction);
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    const response = {
      content: "Ocorreu um erro ao processar esta interação.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(response).catch(() => null);
    } else {
      await interaction.reply(response).catch(() => null);
    }
  }
});

// ============================================
// REGISTRAR COMANDO /CONFIG
// ============================================

client.once(Events.ClientReady, async () => {
  console.log("================================");
  console.log(`ZYPhor online: ${client.user.tag}`);
  console.log(`Servidores: ${client.guilds.cache.size}`);
  console.log("================================");

  try {
    await client.application.commands.set([
      {
        name: "config",
        description: "Abrir o painel de configuração do servidor"
      }
    ]);

    console.log("Comando /config registrado.");
  } catch (error) {
    console.error("Erro registrando /config:", error);
  }
});

// ============================================
// LOG DE ENTRADA E SAÍDA DE SERVIDORES
// ============================================

client.on(Events.GuildCreate, guild => {
  addLog(
    "BOT_JOINED_GUILD",
    `Bot entrou no servidor ${guild.name}.`,
    guild.id
  );
});

client.on(Events.GuildDelete, guild => {
  addLog(
    "BOT_LEFT_GUILD",
    `Bot saiu do servidor ${guild.name}.`,
    guild.id
  );
});

// ============================================
// TRATAMENTO DE ERROS
// ============================================

process.on("unhandledRejection", error => {
  console.error("Promise rejeitada:", error);
});

process.on("uncaughtException", error => {
  console.error("Erro não tratado:", error);
});

// ============================================
// INICIAR BOT
// ============================================

client.login(TOKEN);

// ============================================
// FIM DO INDEX.JS
// ============================================
