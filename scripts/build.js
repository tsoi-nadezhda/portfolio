const { applyApiMode } = require("./api-mode");

// Публикация на GitHub Pages всегда смотрит на публичный API,
// даже если локальная разработка запущена с другим адресом.
applyApiMode("pages");
require("react-scripts/scripts/build");
