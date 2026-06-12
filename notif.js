// Voye yon mesaj tèks sinp
async function sendNotification(sock, numero, mesaj) {
    try {
        await sock.sendMessage(numero, { text: mesaj });
        console.log(`✅ Notifikasyon voye bay ${numero}`);
    } catch (err) {
        console.error('❌ Erè lè w ap voye:', err);
    }
}

// Voye yon notifikasyon ak imaj
async function sendImageNotification(sock, numero, imagePath, caption) {
    try {
        const fs = require('fs');
        await sock.sendMessage(numero, {
            image: fs.readFileSync(imagePath),
            caption: caption
        });
        console.log(`🖼️ Imaj voye bay ${numero}`);
    } catch (err) {
        console.error('❌ Erè:', err);
    }
}

// Voye a yon gwoup (group JID)
async function sendGroupNotification(sock, groupId, mesaj) {
    try {
        await sock.sendMessage(groupId, { text: mesaj });
        console.log(`👥 Notifikasyon voye nan gwoup ${groupId}`);
    } catch (err) {
        console.error('❌ Erè gwoup:', err);
    }
}

// 🔔 Notifikasyon terminal lè yon moun poste stati
function notifTerminal(senderJid, type) {
    const kounye = new Date().toLocaleTimeString('fr-HT');
    const tip = type === 'image' ? '🖼️  Imaj' :
                type === 'video' ? '🎥 Video' :
                type === 'text'  ? '💬 Tèks' : '📌 Enkoni';

    console.log('─────────────────────────────────');
    console.log(`📢 NOUVO STATI DETEKTE!`);
    console.log(`👤 Moun  : ${senderJid}`);
    console.log(`📁 Tip   : ${tip}`);
    console.log(`🕐 Lè    : ${kounye}`);
    console.log('─────────────────────────────────');
}

module.exports = { sendNotification, sendImageNotification, sendGroupNotification, notifTerminal };
