let currentIndex = 0;
let pokemonData = [];
let bookLoaded = false;

const leftPage = document.getElementById("left-page");
const rightPage = document.getElementById("right-page");
const book = document.getElementById("book");

async function loadLocalPokedex() {
  try {
    const response = await fetch("data/pokedex.json");
    const localData = await response.json();
    pokemonData = localData;
    bookLoaded = true;
    renderPages();
    console.log("Pokédex local cargada:", localData.length, "Pokémon");
  } catch (error) {
    console.error("Error cargando Pokédex local:", error);
  }
}

// Carga extendida desde la PokéAPI
async function loadFromAPI() {
  console.log("Descargando Pokédex completa desde PokéAPI...");
  const baseUrl = "https://pokeapi.co/api/v2";

  try {
    const response = await fetch(`${baseUrl}/pokemon?limit=1025`);
    const { results } = await response.json();

    const allPokemon = await Promise.all(
      results.map(async (entry) => {
        const details = await fetch(entry.url).then(r => r.json());
        const species = await fetch(details.species.url).then(r => r.json());

        const forms = species.varieties.map(v => v.pokemon.name);
        const hasMega = forms.some(f => f.includes("mega"));
        const hasGmax = forms.some(f => f.includes("gmax"));
        const hasRegional = forms.some(f =>
          f.match(/-alola|-galar|-hisui|-paldea/)
        );

        return {
          number: details.id,
          name: capitalize(details.name),
          image: details.sprites.other["official-artwork"]?.front_default,
          image_shiny: details.sprites.front_shiny,
          types: details.types.map(t => capitalize(t.type.name)),
          abilities: details.abilities.map(a => capitalize(a.ability.name)),
          stats: Object.fromEntries(details.stats.map(s => [capitalize(s.stat.name), s.base_stat])),
          hasMega,
          hasGmax,
          hasRegional
        };
      })
    );

    // Reemplaza la lista local por la lista completa
    pokemonData = allPokemon;
    console.log("Pokédex API completada:", allPokemon.length, "Pokémon");
    if (bookLoaded) renderPages();
  } catch (error) {
    console.error("Error cargando datos desde la API:", error);
  }
}

function renderPages() {
  const leftPokemon = pokemonData[currentIndex];
  const rightPokemon = pokemonData[currentIndex + 1];
  renderPokemon(leftPage, leftPokemon);
  renderPokemon(rightPage, rightPokemon);
}

function renderPokemon(page, p) {
  if (!p) {
    page.innerHTML = "";
    return;
  }

  page.innerHTML = `
    <div class="poke-entry fade-in">
      <h2>#${p.number} ${p.name}</h2>
      <img src="${p.image}" alt="${p.name}" class="pokemon-img" />
      <p><strong>Tipo:</strong> ${p.types.join(", ")}</p>
      <p><strong>Habilidades:</strong> ${p.abilities.join(", ")}</p>
      <div class="stats">
        ${Object.entries(p.stats).map(([s, v]) => `<p>${s}: ${v}</p>`).join("")}
      </div>
      <div class="extra-info">
        ${p.hasMega ? `<p>Mega-evolución disponible</p>` : ""}
        ${p.hasGmax ? `<p>Gigantamax disponible</p>` : ""}
        ${p.hasRegional ? `<p>Formas regionales disponibles</p>` : ""}
      </div>
      <button onclick="toggleShiny('${p.name}')">Ver Shiny</button>
    </div>
  `;
}

function toggleShiny(name) {
  const poke = pokemonData.find(p => p.name === name);
  if (!poke) return;
  const page = [...document.querySelectorAll(".page")].find(p => p.innerHTML.includes(name));
  const img = page.querySelector("img");
  img.src = img.src === poke.image ? poke.image_shiny : poke.image;
}

document.getElementById("nextBtn").addEventListener("click", () => {
  if (currentIndex < pokemonData.length - 2) {
    currentIndex += 2;
    animateBook("right");
  }
});

document.getElementById("prevBtn").addEventListener("click", () => {
  if (currentIndex >= 2) {
    currentIndex -= 2;
    animateBook("left");
  }
});

function animateBook(direction) {
  book.style.transform = direction === "right" ? "rotateY(-8deg)" : "rotateY(8deg)";
  setTimeout(() => {
    renderPages();
    book.style.transform = "rotateY(0deg)";
  }, 400);
}

document.getElementById("searchBtn").addEventListener("click", () => {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const idx = pokemonData.findIndex(p => p.name.toLowerCase() === query || p.number.toString() === query);
  if (idx !== -1) {
    currentIndex = idx % 2 === 0 ? idx : idx - 1;
    renderPages();
  }
});

document.getElementById("darkModeBtn").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Carga híbrida
loadLocalPokedex().then(loadFromAPI);

