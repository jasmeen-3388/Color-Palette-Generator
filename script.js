
// ==========================================
// COLOR PALETTE STUDIO
// ==========================================

// Each saved palette has an id, a name, an array of colors,
// and a favorite flag.

const STORAGE_KEY = "paletteStudioPalettes";
const COLOR_COUNT = 5;

let savedPalettes = loadPalettes();
let currentColors = [];
let lockedColors = Array(COLOR_COUNT).fill(false);
let currentFormat = "hex";
let hasColorFilter = false;
let editingPaletteId = null;
let colorRequestId = 0;

// Main DOM elements
const paletteContainer = document.querySelector("#generated-palette");
const savedContainer = document.querySelector("#saved-palettes");
const statusMessage = document.querySelector("#status-message");
const emptyMessage = document.querySelector("#empty-message");


// ==========================================
// LOCAL STORAGE
// ==========================================

function loadPalettes() {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
        return [];
    }

    try {
        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            return [];
        }

        // Validate saved data before using it.
        return parsedData
            .filter((palette) => {
                return (
                    palette &&
                    (typeof palette.id === "number" ||
                        typeof palette.id === "string") &&
                    typeof palette.paletteName === "string" &&
                    Array.isArray(palette.colors) &&
                    palette.colors.length === COLOR_COUNT &&
                    palette.colors.every((color) =>
                        /^#[0-9a-fA-F]{6}$/.test(color)
                    )
                );
            })
            .map((palette) => ({
                ...palette,
                fav: Boolean(palette.fav)
            }));

    } catch (error) {
        console.error("Could not read saved palettes:", error);
        return [];
    }
}


function storePalettes() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(savedPalettes)
        );

        return true;

    } catch (error) {
        console.error("Could not save palettes:", error);
        showMessage("Unable to save changes. Storage may be full.");
        return false;
    }
}


// ==========================================
// COLOR CONVERSION FUNCTIONS
// ==========================================

// Convert a number from 0–255 to two hexadecimal digits.
function toHexPart(number) {
    return Math.round(number)
        .toString(16)
        .padStart(2, "0");
}


// Convert HEX color to HSL.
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
        saturation = difference /
            (1 - Math.abs(2 * lightness - 1));

        if (high === red) {
            hue = ((green - blue) / difference) % 6;
        } else if (high === green) {
            hue = (blue - red) / difference + 2;
        } else {
            hue = (red - green) / difference + 4;
        }

        hue *= 60;

        if (hue < 0) {
            hue += 360;
        }
    }

    return {
        hue,
        saturation: saturation * 100,
        lightness: lightness * 100
    };
}


// Convert HSL color to HEX.
function hslToHex(hue, saturation, lightness) {
    const sat = saturation / 100;
    const light = lightness / 100;

    const chroma =
        (1 - Math.abs(2 * light - 1)) * sat;

    const section = hue / 60;

    const second =
        chroma * (1 - Math.abs((section % 2) - 1));

    let red = 0;
    let green = 0;
    let blue = 0;

    if (section < 1) {
        [red, green] = [chroma, second];
    } else if (section < 2) {
        [red, green] = [second, chroma];
    } else if (section < 3) {
        [green, blue] = [chroma, second];
    } else if (section < 4) {
        [green, blue] = [second, chroma];
    } else if (section < 5) {
        [red, blue] = [second, chroma];
    } else {
        [red, blue] = [chroma, second];
    }

    const offset = light - chroma / 2;

    return `#${toHexPart((red + offset) * 255)}${toHexPart(
        (green + offset) * 255
    )}${toHexPart((blue + offset) * 255)}`;
}


// Generate a random HEX color.
function makeRandomColor() {
    const red = Math.floor(Math.random() * 256);
    const green = Math.floor(Math.random() * 256);
    const blue = Math.floor(Math.random() * 256);

    return `#${toHexPart(red)}${toHexPart(green)}${toHexPart(blue)}`;
}


// Generate a random color according to the selected mode.
function makeRandomColorForMode(mode) {
    const hue = Math.floor(Math.random() * 360);

    let saturation = Math.floor(55 + Math.random() * 35);
    let lightness = Math.floor(35 + Math.random() * 35);

    if (mode === "pastel") {
        saturation = 55;
        lightness = 82;
    }

    if (mode === "dark") {
        saturation = 65;
        lightness = 24;
    }

    return hslToHex(hue, saturation, lightness);
}


// Convert HEX to RGB.
function colorAsRgb(hex) {
    const red = parseInt(hex.slice(1, 3), 16);
    const green = parseInt(hex.slice(3, 5), 16);
    const blue = parseInt(hex.slice(5, 7), 16);

    return `rgb(${red}, ${green}, ${blue})`;
}


// Decide whether text should be black or white on a color.
function colorTextColor(hex) {
    const red = parseInt(hex.slice(1, 3), 16);
    const green = parseInt(hex.slice(3, 5), 16);
    const blue = parseInt(hex.slice(5, 7), 16);

    const brightness =
        (red * 299 + green * 587 + blue * 114) / 1000;

    return brightness > 145 ? "#000000" : "#ffffff";
}


// ==========================================
// PALETTE GENERATION
// ==========================================

function makeHarmonyColors(baseColor, harmony, mode) {
    const base = hexToHsl(baseColor);

    let hueSteps;

    if (harmony === "complementary") {
        hueSteps = [0, 180, 0, 180, 0];
    } else if (harmony === "triadic") {
        hueSteps = [0, 120, 240, 120, 0];
    } else {
        hueSteps = [0, 25, 50, 335, 310];
    }

    return hueSteps.map((step, index) => {
        const hue = (base.hue + step + 360) % 360;

        let lightness = Math.min(
            82,
            Math.max(28, base.lightness + (index - 2) * 5)
        );

        let saturation = Math.max(45, base.saturation);

        if (mode === "pastel") {
            lightness = 78 + (index % 2) * 5;
            saturation = 55;
        }

        if (mode === "dark") {
            lightness = 20 + (index % 2) * 7;
            saturation = 65;
        }

        return hslToHex(hue, saturation, lightness);
    });
}


function generate() {
    const harmony = document.querySelector("#harmony-select").value;
    const mode = document.querySelector("#palette-mode").value;

    const baseColor = makeRandomColorForMode(mode);

    const newColors = makeHarmonyColors(
        baseColor,
        harmony,
        mode
    );

    // Keep locked colors while generating the remaining colors.
    currentColors = newColors.map((color, index) =>
        lockedColors[index] && currentColors[index]
            ? currentColors[index]
            : color
    );

    renderCurrentPalette();

    showMessage("A new palette is ready. Lock any colors you want to keep.");
}


// ==========================================
// DISPLAY GENERATED PALETTE
// ==========================================

function renderCurrentPalette() {
    paletteContainer.innerHTML = "";

    currentColors.forEach((color, index) => {
        const card = document.createElement("article");

        card.className = "color-card";

        card.innerHTML = `
            <div class="color-swatch" style="background-color: ${color}">
                <input
                    type="color"
                    value="${color}"
                    aria-label="Choose color ${index + 1}"
                >
            </div>

            <div class="color-card-info">
                <p
                    class="hex-value"
                    style="
                        color: ${colorTextColor(color)};
                        background-color: ${color};
                        padding: 5px;
                        border-radius: 5px;
                    "
                >
                    ${
                        currentFormat === "hex"
                            ? color.toUpperCase()
                            : colorAsRgb(color)
                    }
                </p>

                <div class="color-actions">
                    <button type="button" data-action="copy">
                        Copy ${currentFormat.toUpperCase()}
                    </button>

                    <button type="button" data-action="lock">
                        ${lockedColors[index] ? "Unlock" : "Lock"}
                    </button>

                    <button type="button" data-action="details">
                        Details
                    </button>
                </div>
            </div>
        `;

        // Manually change a color.
        card.querySelector('input[type="color"]')
            .addEventListener("input", (event) => {
                currentColors[index] = event.target.value;
                renderCurrentPalette();
            });

        // Copy individual color.
        card.querySelector('[data-action="copy"]')
            .addEventListener("click", () => {
                copyColor(color);
            });

        // Lock or unlock a color.
        card.querySelector('[data-action="lock"]')
            .addEventListener("click", () => {
                lockedColors[index] = !lockedColors[index];
                renderCurrentPalette();
            });

        // Get color details from the API.
        card.querySelector('[data-action="details"]')
            .addEventListener("click", () => {
                getColorDetails(color);
            });

        paletteContainer.appendChild(card);
    });
}


// ==========================================
// COPY COLOR FUNCTIONS
// ==========================================

async function copyColor(color) {
    try {
        const value =
            currentFormat === "hex"
                ? color.toUpperCase()
                : colorAsRgb(color);

        await navigator.clipboard.writeText(value);

        showMessage(`${value} copied to clipboard.`);

    } catch (error) {
        console.error("Copy failed:", error);
        showMessage(
            "Copy was blocked by the browser. You can select and copy the color manually."
        );
    }
}


async function copyWholePalette() {
    if (currentColors.length === 0) {
        showMessage("Generate a palette first.");
        return;
    }

    try {
        const colors = currentColors
            .map((color) => color.toUpperCase())
            .join("\n");

        await navigator.clipboard.writeText(colors);

        showMessage("All five HEX codes copied to clipboard.");

    } catch (error) {
        console.error("Copy failed:", error);
        showMessage(
            "Copy was blocked. You can select the HEX codes and copy them manually."
        );
    }
}


// ==========================================
// EXTERNAL COLOR API
// ==========================================

async function getColorDetails(color) {
    const details = document.querySelector("#color-info");

    // A unique number helps ignore older API responses.
    const requestId = ++colorRequestId;

    details.textContent =
        `Looking up ${color.toUpperCase()}...`;

    try {
        const hex = color.replace("#", "");

        const response = await fetch(
            `https://www.thecolorapi.com/id?hex=${hex}`
        );

        if (!response.ok) {
            throw new Error("The color service did not respond successfully.");
        }

        const data = await response.json();

        // Ignore the response if another color was requested later.
        if (requestId !== colorRequestId) {
            return;
        }

        details.textContent =
            `${color.toUpperCase()} is called ${data.name.value}. ` +
            `RGB: ${data.rgb.value}. ` +
            `HSL: ${data.hsl.value}.`;

    } catch (error) {
        if (requestId !== colorRequestId) {
            return;
        }

        details.textContent =
            "Color details are unavailable right now. The palette tools still work without the color service.";

        console.error("Color lookup failed:", error);
    }
}


// ==========================================
// STATUS MESSAGE
// ==========================================

function showMessage(message) {
    statusMessage.textContent = message;

    window.clearTimeout(showMessage.timer);

    showMessage.timer = window.setTimeout(() => {
        statusMessage.textContent = "";
    }, 3000);
}


// ==========================================
// CREATE AND UPDATE PALETTE
// ==========================================

function savePalette() {
    if (currentColors.length !== COLOR_COUNT) {
        showMessage("Generate a palette before saving it.");
        return;
    }

    const input = document.querySelector("#palette-name");

    const paletteName = input.value.trim() || "My palette";

    // UPDATE an existing palette.
    if (editingPaletteId !== null) {
        const index = savedPalettes.findIndex(
            (palette) => palette.id === editingPaletteId
        );

        if (index === -1) {
            showMessage("Palette not found. Please try again.");
            cancelEdit();
            return;
        }

        const oldPalettes = savedPalettes;

        savedPalettes = savedPalettes.map((palette) => {
            if (palette.id === editingPaletteId) {
                return {
                    ...palette,
                    paletteName: paletteName,
                    colors: [...currentColors]
                };
            }

            return palette;
        });

        if (!storePalettes()) {
            savedPalettes = oldPalettes;
            return;
        }

        showMessage("Palette updated successfully!");

        editingPaletteId = null;

        document.querySelector("#save-button").textContent =
            "Save palette";

        const cancelButton =
            document.querySelector("#cancel-edit-button");

        if (cancelButton) {
            cancelButton.hidden = true;
        }

    } else {
        // CREATE a new palette.
        const duplicate = savedPalettes.some((palette) =>
            palette.paletteName.toLowerCase() ===
                paletteName.toLowerCase() &&
            palette.colors.join(",") === currentColors.join(",")
        );

        if (duplicate) {
            showMessage("That palette is already saved.");
            return;
        }

        const newPalette = {
            id: Date.now(),
            paletteName: paletteName,
            colors: [...currentColors],
            fav: false
        };

        savedPalettes.push(newPalette);

        if (!storePalettes()) {
            savedPalettes.pop();
            return;
        }

        showMessage("Palette saved successfully!");
    }

    renderSavedPalettes();

    input.value = "";
}


// ==========================================
// CANCEL EDIT FUNCTION
// ==========================================

function cancelEdit() {
    editingPaletteId = null;

    document.querySelector("#palette-name").value = "";

    document.querySelector("#save-button").textContent =
        "Save palette";

    const cancelButton =
        document.querySelector("#cancel-edit-button");

    if (cancelButton) {
        cancelButton.hidden = true;
    }

    renderCurrentPalette();

    showMessage("Edit cancelled.");
}


// ==========================================
// EDIT EXISTING PALETTE
// ==========================================

function editPalette(palette) {
    editingPaletteId = palette.id;

    currentColors = [...palette.colors];

    lockedColors = Array(COLOR_COUNT).fill(false);

    document.querySelector("#palette-name").value =
        palette.paletteName;

    document.querySelector("#save-button").textContent =
        "Update palette";

    const cancelButton =
        document.querySelector("#cancel-edit-button");

    if (cancelButton) {
        cancelButton.hidden = false;
    }

    renderCurrentPalette();

    document.querySelector("#generator").scrollIntoView({
        behavior: "smooth"
    });

    showMessage("Edit your palette and click Update palette.");
}


// ==========================================
// DISPLAY SAVED PALETTES
// ==========================================

function renderSavedPalettes() {
    const searchText = document
        .querySelector("#search-input")
        .value.trim()
        .toLowerCase();

    const filterColor = document
        .querySelector("#color-filter")
        .value.trim()
        .toLowerCase();

    const favoriteFilter =
        document.querySelector("#favorite-filter");

    const favoritesOnly =
        favoriteFilter ? favoriteFilter.checked : false;

    // SEARCH AND FILTER using filter().
    const visiblePalettes = savedPalettes.filter((palette) => {
        const matchesName =
            palette.paletteName.toLowerCase().includes(searchText);

        const matchesColor =
            !hasColorFilter ||
            palette.colors.some(
                (color) => color.toLowerCase() === filterColor
            );

        const matchesFavorite =
            !favoritesOnly || palette.fav === true;

        return (
            matchesName &&
            matchesColor &&
            matchesFavorite
        );
    });

    savedContainer.innerHTML = "";

    emptyMessage.hidden = visiblePalettes.length > 0;

    if (savedPalettes.length > 0 && visiblePalettes.length === 0) {
        emptyMessage.textContent =
            "No saved palettes match these filters.";
    } else {
        emptyMessage.textContent =
            "No palettes saved yet. Make one above and save it here.";
    }

    // Dynamically render each saved palette.
    visiblePalettes.forEach((palette) => {
        const card = document.createElement("article");

        card.className = "saved-card";

        card.innerHTML = `
            <h3>
                ${escapeText(palette.paletteName)}
                ${palette.fav ? "★" : ""}
            </h3>

            <div class="saved-swatches" aria-label="Palette colors">
                ${palette.colors
                    .map(
                        (color) =>
                            `<span title="${color}" style="background-color: ${color}"></span>`
                    )
                    .join("")}
            </div>

            <p class="saved-card-colors">
                ${palette.colors
                    .map((color) => color.toUpperCase())
                    .join(" · ")}
            </p>

            <div class="saved-actions">
                <button type="button" data-action="favorite">
                    ${palette.fav ? "Unfavorite" : "Favorite"}
                </button>

                <button type="button" data-action="load">
                    Load
                </button>

                <button type="button" data-action="edit">
                    Edit
                </button>

                <button type="button" data-action="delete">
                    Delete
                </button>
            </div>
        `;

        // FAVORITE / UNFAVORITE
        card.querySelector('[data-action="favorite"]')
            .addEventListener("click", () => {
                const oldValue = palette.fav;

                palette.fav = !palette.fav;

                if (!storePalettes()) {
                    palette.fav = oldValue;
                    return;
                }

                renderSavedPalettes();
            });

        // LOAD saved palette into generator.
        card.querySelector('[data-action="load"]')
            .addEventListener("click", () => {
                currentColors = [...palette.colors];

                lockedColors = Array(COLOR_COUNT).fill(false);

                // Exit edit mode if another palette is loaded.
                editingPaletteId = null;

                document.querySelector("#palette-name").value =
                    palette.paletteName;

                document.querySelector("#save-button").textContent =
                    "Save palette";

                const cancelButton =
                    document.querySelector("#cancel-edit-button");

                if (cancelButton) {
                    cancelButton.hidden = true;
                }

                renderCurrentPalette();

                showMessage("Palette loaded into the generator.");

                document.querySelector("#generator").scrollIntoView({
                    behavior: "smooth"
                });
            });

        // EDIT saved palette.
        card.querySelector('[data-action="edit"]')
            .addEventListener("click", () => {
                editPalette(palette);
            });

        // DELETE saved palette.
        card.querySelector('[data-action="delete"]')
            .addEventListener("click", () => {
                const oldPalettes = savedPalettes;

                savedPalettes = savedPalettes.filter(
                    (item) => item.id !== palette.id
                );

                if (!storePalettes()) {
                    savedPalettes = oldPalettes;
                    return;
                }

                // If the deleted palette was being edited,
                // exit edit mode.
                if (editingPaletteId === palette.id) {
                    editingPaletteId = null;

                    document.querySelector("#palette-name").value = "";

                    document.querySelector("#save-button").textContent =
                        "Save palette";

                    const cancelButton =
                        document.querySelector("#cancel-edit-button");

                    if (cancelButton) {
                        cancelButton.hidden = true;
                    }
                }

                showMessage("Palette deleted successfully.");

                renderSavedPalettes();
            });

        savedContainer.appendChild(card);
    });

    // Update statistics after rendering saved palettes.
    renderStats();
}


// ==========================================
// PALETTE STATISTICS USING reduce()
// ==========================================

function renderStats() {
    const totalPalettesElement =
        document.querySelector("#total-palettes");

    const totalColorsElement =
        document.querySelector("#total-colors");

    const averageBrightnessElement =
        document.querySelector("#average-brightness");

    // These elements are optional until added to index.html.
    if (
        !totalPalettesElement ||
        !totalColorsElement ||
        !averageBrightnessElement
    ) {
        return;
    }

    const totalPalettes = savedPalettes.length;

    // Count all colors using reduce().
    const totalColors = savedPalettes.reduce(
        (total, palette) => total + palette.colors.length,
        0
    );

    // Calculate total brightness of all saved colors.
    const totalBrightness = savedPalettes.reduce(
        (total, palette) => {
            const paletteBrightness = palette.colors.reduce(
                (sum, color) => {
                    const red = parseInt(color.slice(1, 3), 16);
                    const green = parseInt(color.slice(3, 5), 16);
                    const blue = parseInt(color.slice(5, 7), 16);

                    const brightness =
                        (red * 299 + green * 587 + blue * 114) / 1000;

                    return sum + brightness;
                },
                0
            );

            return total + paletteBrightness;
        },
        0
    );

    const averageBrightness =
        totalColors > 0
            ? (totalBrightness / totalColors).toFixed(1)
            : "0";

    totalPalettesElement.textContent = totalPalettes;
    totalColorsElement.textContent = totalColors;
    averageBrightnessElement.textContent = averageBrightness;
}


// ==========================================
// CLEAR SEARCH AND FILTERS
// ==========================================

function clearFilters() {
    document.querySelector("#search-input").value = "";

    document.querySelector("#color-filter").value = "";

    hasColorFilter = false;

    const favoriteFilter =
        document.querySelector("#favorite-filter");

    if (favoriteFilter) {
        favoriteFilter.checked = false;
    }

    renderSavedPalettes();

    showMessage("All filters cleared.");
}


// ==========================================
// SECURITY: ESCAPE USER TEXT
// ==========================================

function escapeText(text) {
    const safeText = document.createElement("span");

    safeText.textContent = text;

    return safeText.innerHTML;
}


// ==========================================
// CHANGE HEX / RGB DISPLAY FORMAT
// ==========================================

function setFormat(format) {
    currentFormat = format;

    document
        .querySelector("#hex-format-button")
        .classList.toggle("active", format === "hex");

    document
        .querySelector("#rgb-format-button")
        .classList.toggle("active", format === "rgb");

    document
        .querySelector("#hex-format-button")
        .setAttribute("aria-pressed", format === "hex");

    document
        .querySelector("#rgb-format-button")
        .setAttribute("aria-pressed", format === "rgb");

    renderCurrentPalette();
}


// ==========================================
// EVENT LISTENERS
// ==========================================

// Generate palette.
document
    .querySelector("#generate-button")
    .addEventListener("click", generate);


// Save or update palette.
document
    .querySelector("#save-button")
    .addEventListener("click", savePalette);


// Cancel edit.
const cancelEditButton =
    document.querySelector("#cancel-edit-button");

if (cancelEditButton) {
    cancelEditButton.addEventListener("click", cancelEdit);
}


// Search saved palettes.
document
    .querySelector("#search-input")
    .addEventListener("input", renderSavedPalettes);


// Filter palettes by exact HEX color.
document
    .querySelector("#color-filter")
    .addEventListener("input", () => {
        const filterValue = document
            .querySelector("#color-filter")
            .value.trim();

        hasColorFilter = filterValue.length > 0;

        renderSavedPalettes();
    });


// Favorite-only filter.
const favoriteFilter =
    document.querySelector("#favorite-filter");

if (favoriteFilter) {
    favoriteFilter.addEventListener(
        "change",
        renderSavedPalettes
    );
}


// Clear all filters.
const clearFiltersButton =
    document.querySelector("#clear-filters-button");

if (clearFiltersButton) {
    clearFiltersButton.addEventListener(
        "click",
        clearFilters
    );
}


// Switch to HEX format.
document
    .querySelector("#hex-format-button")
    .addEventListener("click", () => setFormat("hex"));


// Switch to RGB format.
document
    .querySelector("#rgb-format-button")
    .addEventListener("click", () => setFormat("rgb"));


// Copy complete palette.
document
    .querySelector("#copy-palette-button")
    .addEventListener("click", copyWholePalette);


// Generate a new palette when mode changes.
document
    .querySelector("#palette-mode")
    .addEventListener("change", generate);


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

renderSavedPalettes();
generate();
