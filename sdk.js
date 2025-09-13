export const CLIENT_ID = "1416065163726946414";

export async function initDiscord() {
  const statusEl = document.getElementById('discordStatus');
  try {
    if (window.DiscordSDK) {
      const discordSdk = new window.DiscordSDK(CLIENT_ID);
      await discordSdk.ready();
      statusEl.textContent = "متصل ببيئة ديسكورد ✅";
      window.__discordSdk = discordSdk;
      return { ok: true, discordSdk };
    } else {
      statusEl.textContent = "تعمل خارج ديسكورد (وضع المتصفح)";
      return { ok: false, reason: "not_in_discord" };
    }
  } catch (e) {
    statusEl.textContent = "تعذر الاتصال بديسكورد — ستعمل اللعبة بدون مزايا الديسكورد";
    console.error("Discord init error", e);
    return { ok: false, error: e };
  }
}
