# Color Palette Generator

A beginner-friendly web application for creating, viewing, editing, and saving color palettes. It is built using **HTML, CSS, and plain JavaScript**, without any frameworks, backend, or database.

## Features

### 🎨 Palette Generation
- Generate palettes containing five colors.
- Choose from three palette modes: Random, Pastel, and Dark.
- Select different color harmony options: Analogous, Complementary, and Triadic.
- Lock individual colors to keep them unchanged while generating a new palette.

### 🌈 Color Information
- View color codes in HEX or RGB format.
- Copy an individual color code.
- Copy all five HEX color codes with one click.
- View color names and additional details using The Color API.

### 💾 Palette Management
- Save generated palettes with custom names.
- View all saved palettes.
- Load a saved palette into the generator.
- Edit an existing palette and update its name or colors.
- Cancel editing without changing the saved palette.
- Mark palettes as favorites.
- Delete saved palettes.

### 🔍 Search and Filtering
- Search saved palettes by name.
- Filter palettes using a HEX color code.
- Show only favorite palettes.
- Clear all applied filters.

### 📊 Palette Statistics
- Display the total number of saved palettes.
- Calculate the total number of colors across saved palettes.
- Display the average brightness of saved colors.

### 📱 Additional Features
- Responsive layout for different screen sizes.
- Dynamic page updates using JavaScript DOM manipulation.
- Store saved palettes in the browser using Local Storage.

## Technologies Used

- **HTML5** – Structure and content of the application.
- **CSS3** – Styling, layout, and responsive design.
- **JavaScript (ES6)** – Palette generation, DOM manipulation, event handling, array methods, and Local Storage.
- **The Color API** – Fetch color names and additional color information.

## Project Structure

```text
Color-Palette-Generator/
│
├── index.html    # Structure and controls
├── style.css     # Styling and responsive layout
├── script.js     # Application logic and functionality
└── README.md     # Project documentation
```

## How to Run the Project

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` in your browser.
4. Alternatively, install and use the Live Server extension in VS Code.
5. Generate a palette and explore the available features.

## Storage and API Information

- Saved palettes are stored locally in the browser using **Local Storage**.
- Your saved palettes remain available in the same browser unless its stored site data is cleared.
- Data is not automatically synchronized across different browsers or devices.
- The Color API requires an active internet connection to retrieve color details.
- Palette generation, editing, copying, filtering, and local saving work without a backend.

## Learning Outcomes

Through this project, the following web development concepts are demonstrated:

- HTML page structure and CSS styling.
- JavaScript functions, objects, and arrays.
- Array methods such as `map()`, `filter()`, and `reduce()`.
- DOM manipulation and event handling.
- CRUD operations (Create, Read, Update, and Delete).
- Browser Local Storage.
- Fetch API and asynchronous JavaScript using `async/await`.
- Responsive web design.

## Author

Developed as a Web Development project using HTML, CSS, and JavaScript.
