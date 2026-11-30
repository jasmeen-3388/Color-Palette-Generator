// Each saved palette has an id, a name, an array of colors, and a favorite flag.
const STORAGE_KEY = "paletteStudioPalettes";
const COLOR_COUNT = 5;
let savedPalettes = loadPalettes();
let currentColors = [];
let lockedColors = Array(COLOR_COUNT).fill(false);
let currentFormat = "hex";
let hasColorFilter = false;

const paletteContainer = document.querySelector("#generated-palette");
const savedContainer = document.querySelector("#saved-palettes");
const statusMessage = document.querySelector("#status-message");
const emptyMessage = document.querySelector("#empty-message");

function loadPalettes() {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (!savedData) return [];

  try {
    return JSON.parse(savedData);
  } catch (error) {
    console.error("Could not read saved palettes:", error);
    return [];
  }
}

function storePalettes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPalettes));
}

// Convert a number from 0–255 to two hexadecimal digits.
function toHexPart(number) {
  return Math.round(number).toString(16).padStart(2, "0");
}

function makeRandomColor() {
  const red = Math.floor(Math.random() * 256);
  const green = Math.floor(Math.random() * 256);
  const blue = Math.floor(Math.random() * 256);
  return `#${toHexPart(red)}${toHexPart(green)}${toHexPart(blue)}`;
}

function hexToHsl(hex) {
  const red = parseInt(hex.slice(1, 3), 16) / 255;
  const green = parseInt(hex.slice(3, 5), 16) / 255;
  const blue = parseInt(hex.slice(5, 7), 16) / 255;
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const difference = high - low;
  let hue = 0;
  let saturation = 0;
  const lightness = (high + low) / 2;

  if (difference !== 0) {
    saturation = difference / (1 - Math.abs(2 * lightness - 1));
    if (high === red) hue = ((green - blue) / difference) % 6;
    else if (high === green) hue = (blue - red) / difference + 2;
    else hue = (red - green) / difference + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return { hue, saturation: saturation * 100, lightness: lightness * 100 };
}

function hslToHex(hue, saturation, lightness) {
  const sat = saturation / 100;
  const light = lightness / 100;
  const chroma = (1 - Math.abs(2 * light - 1)) * sat;
  const section = hue / 60;
  const second = chroma * (1 - Math.abs((section % 2) - 1));
  let red = 0, green = 0, blue = 0;

  if (section < 1) [red, green] = [chroma, second];
  else if (section < 2) [red, green] = [second, chroma];
  else if (section < 3) [green, blue] = [chroma, second];
  else if (section < 4) [green, blue] = [second, chroma];
  else if (section < 5) [red, blue] = [second, chroma];
  else [red, blue] = [chroma, second];

  const offset = light - chroma / 2;
  return `#${toHexPart((red + offset) * 255)}${toHexPart((green + offset) * 255)}${toHexPart((blue + offset) * 255)}`;
}

// The harmony setting decides how far apart the hues are on the color wheel.
function makeHarmonyColors(baseColor, harmony, mode) {
  const base = hexToHsl(baseColor);
  let hueSteps;
  if (harmony === "complementary") hueSteps = [0, 180, 0, 180, 0];
  else if (harmony === "triadic") hueSteps = [0, 120, 240, 120, 0];
  else hueSteps = [0, 25, 50, 335, 310];

  return hueSteps.map((step, index) => {
    const hue = (base.hue + step + 360) % 360;
    let lightness = Math.min(82, Math.max(28, base.lightness + (index - 2) * 5));
    let saturation = Math.max(45, base.saturation);
    if (mode === "pastel") { lightness = 78 + (index % 2) * 5; saturation = 55; }
    if (mode === "dark") { lightness = 20 + (index % 2) * 7; saturation = 65; }
    return hslToHex(hue, saturation, lightness);
  });
}

function makeRandomColorForMode(mode) {
  const hue = Math.floor(Math.random() * 360);
  let saturation = Math.floor(55 + Math.random() * 35);
  let lightness = Math.floor(35 + Math.random() * 35);
  if (mode === "pastel") { saturation = 55; lightness = 82; }
  if (mode === "dark") { saturation = 65; lightness = 24; }
  return hslToHex(hue, saturation, lightness);
}

function colorTextColor(hex) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 145 ? "#000000" : "#ffffff";
}

function colorAsRgb(hex) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return `rgb(${red}, ${green}, ${blue})`;
}

function generate() {
  const harmony = document.querySelector("#harmony-select").value;
  const mode = document.querySelector("#palette-mode").value;
  const baseColor = makeRandomColorForMode(mode);
  const newColors = makeHarmonyColors(baseColor, harmony, mode);

  currentColors = newColors.map((color, index) =>
    lockedColors[index] && currentColors[index] ? currentColors[index] : color
  );
  renderCurrentPalette();
  showMessage("A new palette is ready. Lock any colors you want to keep.");
}

function renderCurrentPalette() {
  paletteContainer.innerHTML = "";

  currentColors.forEach((color, index) => {
    const card = document.createElement("article");
    card.className = "color-card";
    card.innerHTML = `
      <div class="color-swatch" style="background-color: ${color}">
        <input type="color" value="${color}" aria-label="Choose color ${index + 1}">
      </div>
      <div class="color-card-info">
        <p class="hex-value" style="color: ${colorTextColor(color)}; background-color: ${color}; padding: 5px; border-radius: 5px;">${currentFormat === "hex" ? color.toUpperCase() : colorAsRgb(color)}</p>
        <div class="color-actions">
          <button type="button" data-action="copy">Copy ${currentFormat.toUpperCase()}</button>
          <button type="button" data-action="lock">${lockedColors[index] ? "Unlock" : "Lock"}</button>
          <button type="button" data-action="details">Details</button>
        </div>
      </div>`;

    card.querySelector('input[type="color"]').addEventListener("input", (event) => {
      currentColors[index] = event.target.value;
      renderCurrentPalette();
    });
    card.querySelector('[data-action="copy"]').addEventListener("click", () => copyColor(color));
    card.querySelector('[data-action="lock"]').addEventListener("click", () => {
      lockedColors[index] = !lockedColors[index];
      renderCurrentPalette();
    });
    card.querySelector('[data-action="details"]').addEventListener("click", () => getColorDetails(color));
    paletteContainer.appendChild(card);
  });
}

async function copyColor(color) {
  try {
    const value = currentFormat === "hex" ? color.toUpperCase() : colorAsRgb(color);
    await navigator.clipboard.writeText(value);
    showMessage(`${value} copied to clipboard.`);
  } catch (error) {
    showMessage("Copy was blocked by the browser. You can select and copy the HEX text.");
  }
}

async function copyWholePalette() {
  try {
    await navigator.clipboard.writeText(currentColors.map((color) => color.toUpperCase()).join("\n"));
    showMessage("All five HEX codes copied to clipboard.");
  } catch (error) {
    showMessage("Copy was blocked. You can select the HEX codes and copy them manually.");
  }
}

async function getColorDetails(color) {
  const details = document.querySelector("#color-info");
  details.textContent = `Looking up ${color.toUpperCase()}…`;

  try {
    const hex = color.replace("#", "");
    const response = await fetch(`https://www.thecolorapi.com/id?hex=${hex}`);
    if (!response.ok) throw new Error("The color service did not respond successfully.");
    const data = await response.json();
    details.textContent = `${color.toUpperCase()} is called ${data.name.value}. RGB: ${data.rgb.value}. HSL: ${data.hsl.value}.`;
  } catch (error) {
    details.textContent = "Color details are unavailable right now. The palette tools still work without the color service.";
    console.error("Color lookup failed:", error);
  }
}

function showMessage(message) {
  statusMessage.textContent = message;
  window.clearTimeout(showMessage.timer);
  showMessage.timer = window.setTimeout(() => { statusMessage.textContent = ""; }, 3000);
}

function savePalette() {
  if (currentColors.length === 0) {
    showMessage("Generate a palette before saving it.");
    return;
  }

  const input = document.querySelector("#palette-name");
  const paletteName = input.value.trim() || "My palette";
  const duplicate = savedPalettes.some((palette) =>
    palette.paletteName.toLowerCase() === paletteName.toLowerCase() &&
    palette.colors.join(",") === currentColors.join(",")
  );

  if (duplicate) {
    showMessage("That palette is already saved.");
    return;
  }

  const palette = {
    id: Date.now(),
    paletteName,
    colors: [...currentColors],
    fav: false
  };
  savedPalettes.push(palette);
  storePalettes();
  renderSavedPalettes();
  input.value = "";
  showMessage("Palette saved in this browser.");
}

function renderSavedPalettes() {
  const searchText = document.querySelector("#search-input").value.trim().toLowerCase();
  const filterColor = document.querySelector("#color-filter").value.toLowerCase();
  const visiblePalettes = savedPalettes.filter((palette) => {
    const matchesName = palette.paletteName.toLowerCase().includes(searchText);
    const matchesColor = !hasColorFilter ||
  palette.colors.some((color) => color.toLowerCase() === filterColor);
    return matchesName && matchesColor;
  });

  savedContainer.innerHTML = "";
  emptyMessage.hidden = visiblePalettes.length > 0;
  if (savedPalettes.length > 0 && visiblePalettes.length === 0) {
    emptyMessage.textContent = "No saved palettes match these filters.";
  } else {
    emptyMessage.textContent = "No palettes saved yet. Make one above and save it here.";
  }

  visiblePalettes.forEach((palette) => {
    const card = document.createElement("article");
    card.className = "saved-card";
    card.innerHTML = `
      <h3>${escapeText(palette.paletteName)} ${palette.fav ? "★" : ""}</h3>
      <div class="saved-swatches" aria-label="Palette colors">
        ${palette.colors.map((color) => `<span title="${color}" style="background-color: ${color}"></span>`).join("")}
      </div>
      <p class="saved-card-colors">${palette.colors.map((color) => color.toUpperCase()).join(" · ")}</p>
      <div class="saved-actions">
        <button type="button" data-action="favorite">${palette.fav ? "Unfavorite" : "Favorite"}</button>
        <button type="button" data-action="load">Load</button>
        <button type="button" data-action="delete">Delete</button>
      </div>`;

    card.querySelector('[data-action="favorite"]').addEventListener("click", () => {
      palette.fav = !palette.fav;
      storePalettes();
      renderSavedPalettes();
    });
    card.querySelector('[data-action="load"]').addEventListener("click", () => {
      currentColors = [...palette.colors];
      lockedColors = Array(COLOR_COUNT).fill(false);
      document.querySelector("#palette-name").value = palette.paletteName;
      renderCurrentPalette();
      showMessage("Palette loaded into the generator.");
      document.querySelector("#generator").scrollIntoView({ behavior: "smooth" });
    });
    card.querySelector('[data-action="delete"]').addEventListener("click", () => {
      savedPalettes = savedPalettes.filter((item) => item.id !== palette.id);
      storePalettes();
      renderSavedPalettes();
    });
    savedContainer.appendChild(card);
  });
}

function escapeText(text) {
  const safeText = document.createElement("span");
  safeText.textContent = text;
  return safeText.innerHTML;
}

document.querySelector("#generate-button").addEventListener("click", generate);
document.querySelector("#save-button").addEventListener("click", savePalette);
document.querySelector("#search-input").addEventListener("input", renderSavedPalettes);
document.querySelector("#color-filter").addEventListener("input", () => {
  hasColorFilter = true;
  renderSavedPalettes();
});
document.querySelector("#hex-format-button").addEventListener("click", () => setFormat("hex"));
document.querySelector("#rgb-format-button").addEventListener("click", () => setFormat("rgb"));
document.querySelector("#copy-palette-button").addEventListener("click", copyWholePalette);
document.querySelector("#palette-mode").addEventListener("change", generate);

function setFormat(format) {
  currentFormat = format;
  document.querySelector("#hex-format-button").classList.toggle("active", format === "hex");
  document.querySelector("#rgb-format-button").classList.toggle("active", format === "rgb");
  document.querySelector("#hex-format-button").setAttribute("aria-pressed", format === "hex");
  document.querySelector("#rgb-format-button").setAttribute("aria-pressed", format === "rgb");
  renderCurrentPalette();
}

renderSavedPalettes();
generate();
