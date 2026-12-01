// Адрес API для локальной разработки и для GitHub Pages.
const API = {
    local: "http://127.0.0.1:3001/api/1.0/",
    pages: "https://tsoi.duckdns.org/api/1.0/",
};

function applyApiMode(mode) {
    const selected = mode === "pages" ? "pages" : "local";
    process.env.REACT_APP_API_URL = API[selected];
    console.log(`Frontend API (${selected}): ${API[selected]}`);
    return selected;
}

module.exports = { API, applyApiMode };
