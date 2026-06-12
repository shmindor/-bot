const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
const path = require('path');
const { notifTerminal } = require('./notif');
 
const EMOJI_LIST = ['❤️', '🔥', '😍', '👏', '😂', '😮', '💯', '🥰', '👀', '🤩', '💪', '✨'];
const BOT_NAME   = 'Bot_Shmindor';
const OWNER_NAME = 'Owner';
const VERSION    = '1.0.0';
const PREFIX     = '.';
const startTime  = Date.now();
 
// ✅ Sou Koyeb, itilize /tmp pou sesyon an si pa gen dòski pèsistan
const AUTH_FOLDER = process.env.AUTH_FOLDER || './auth_info';
 
function emojiAleatori() {
    return EMOJI_LIST[Math.floor(Math.random() * EMOJI_LIST.length)];
}
 
function getUptime() {
    const ms = Date.now() - startTime;
    const h  = Math.floor(ms / 3600000);
    const m  = Math.floor((ms % 3600000) / 60000);
    const s  = Math.floor((ms % 60000) / 1000);
    return `${h}h ${m}m ${s}s`;
}
 
async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
    const { version } = await fetchLatestBaileysVersion();
 
    const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        shouldIgnoreJid: jid => false,
        getMessage: async () => ({ conversation: '' }),
    });
 
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
 
        if (qr) {
            console.log('📱 Scane QR code sa a ak WhatsApp ou:');
            qrcode.generate(qr, { small: true });
            // ✅ Montre QR nan tèks tou pou Koyeb logs
            console.log('🔗 QR Data:', qr);
        }
 
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('🔄 Rekonekte:', shouldReconnect);
            if (shouldReconnect) startBot();
        }
 
        if (connection === 'open') {
            console.log(`✅ ${BOT_NAME} konekte!`);
            console.log(`👤 JID: ${sock.user?.id}`);
            console.log(`🎯 Prefix: ${PREFIX} | Kòmand: ping, menu, alive, uptime`);
        }
    });
 
    // ============================
    // 📩 KÒMAND HANDLER
    // ============================
    sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const msg of messages) {
            const jid      = msg.key?.remoteJid;
            const isStatus = jid === 'status@broadcast';
 
            if (isStatus) {
                await likeStati(msg);
                continue;
            }
 
            if (!msg.message || msg.key?.fromMe) continue;
 
            const body = msg.message?.conversation
                      || msg.message?.extendedTextMessage?.text
                      || '';
 
            if (!body.startsWith(PREFIX)) continue;
 
            const cmd      = body.slice(PREFIX.length).trim().toLowerCase().split(' ')[0];
            const from     = jid;
            const pushName = msg.pushName || 'Ou';
 
            console.log(`📨 Kòmand: ${PREFIX}${cmd} — depi ${pushName}`);
 
            if (cmd === 'ping') {
                const before = Date.now();
                await sock.sendMessage(from, { text: '🏓 Pong!' }, { quoted: msg });
                const after = Date.now();
                await sock.sendMessage(from, { text: `⚡ *Latency:* ${after - before}ms` }, { quoted: msg });
            }
 
            else if (cmd === 'alive') {
                await sock.sendMessage(from, {
                    text:
`╭───( 🤖 *${BOT_NAME}* )───
> ✅ Bot la *aktif* epi ap kouri!
> ⏱️ *Uptime:* ${getUptime()}
> 🔖 *Vèsyon:* ${VERSION}
╰──────────────────☉`
                }, { quoted: msg });
            }
 
            else if (cmd === 'uptime') {
                await sock.sendMessage(from, {
                    text: `⏱️ *Uptime:* ${getUptime()}`
                }, { quoted: msg });
            }
 
            else if (cmd === 'menu') {
                await sock.sendMessage(from, {
                    text:
`Ugh, *${pushName}*... ou ankò? Bon, men menü a.
 
╭───( \`𝐁𝐨𝐭 𝐈𝐧𝐟𝐨\` )───
> \`»\` 𝐁𝐨𝐭 𝐍𝐚𝐦𝐞 : ${BOT_NAME}
> \`»\` 𝐎𝐰𝐧𝐞𝐫 : ${OWNER_NAME}
> \`»\` 𝐕𝐞𝐫𝐬𝐢𝐨𝐧 : ${VERSION}
> \`»\` 𝐑𝐮𝐧 𝐓𝐢𝐦𝐞 : ${getUptime()}
╰──────────────────☉
 
╭───( \`𝐁𝐎𝐓 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒\` )───
> » ${PREFIX}ping
> » ${PREFIX}alive
> » ${PREFIX}uptime
> » ${PREFIX}menu
╰──────────────────☉`
                }, { quoted: msg });
            }
 
            else {
                await sock.sendMessage(from, {
                    text: `❓ Kòmand *${PREFIX}${cmd}* pa egziste.\nTape *${PREFIX}menu* pou wè lis la.`
                }, { quoted: msg });
            }
        }
    });
 
    sock.ev.on('statuses.upsert', async ({ statuses }) => {
        for (const status of statuses) {
            await likeStati(status);
        }
    });
 
    sock.ev.on('creds.update', saveCreds);
 
    // ============================
    // ❤️ LIKE STATI
    // ============================
    async function likeStati(msg) {
        try {
            const key = msg.key;
            const senderJid = key.addressingMode === 'lid' && key.remoteJidAlt
                ? key.remoteJidAlt
                : (key.participant ?? key.remoteJid);
 
            const myJid = sock.user?.id;
            if (!senderJid || senderJid === myJid) return;
 
            const msgObj = msg.message ?? {};
            const tip = msgObj.imageMessage        ? 'image' :
                        msgObj.videoMessage        ? 'video' :
                        msgObj.extendedTextMessage ? 'text'  :
                        msgObj.conversation        ? 'text'  : 'unknown';
 
            notifTerminal(senderJid, tip);
 
            const reactionKey = {
                remoteJid  : 'status@broadcast',
                id         : key.id,
                participant: senderJid,
                fromMe     : false,
            };
 
            await sock.readMessages([reactionKey]);
            await new Promise(r => setTimeout(r, 500));
 
            const emoji = emojiAleatori();
            await sock.sendMessage('status@broadcast',
                { react: { text: emoji, key: reactionKey } },
                { statusJidList: [senderJid, myJid] }
            );
 
            console.log(`${emoji} Reaction voye bay: ${senderJid}`);
 
        } catch (err) {
            console.error('❌ Erè like:', err.message);
        }
 
        const dèlè = Math.floor(Math.random() * 2000) + 1000;
        await new Promise(r => setTimeout(r, dèlè));
    }
}
 
startBot();