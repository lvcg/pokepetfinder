const apiBaseUrl = window.POKE_API_BASE_URL || 'https://pokeapi.co/api/v2';

const fallbackPokemon = {
  bulbasaur: {
    name: 'bulbasaur',
    height: 7,
    weight: 69,
    types: ['grass', 'poison'],
    image: 'img/pokemon.jpeg',
    locations: ['kanto starter selection'],
  },
  eevee: {
    name: 'eevee',
    height: 3,
    weight: 65,
    types: ['normal'],
    image: 'img/pokemon.jpeg',
    locations: ['celadon city', 'pokemon mansion'],
  },
  pikachu: {
    name: 'pikachu',
    height: 4,
    weight: 60,
    types: ['electric'],
    image: 'img/pokemon.jpeg',
    locations: ['viridian forest', 'power plant'],
  },
  squirtle: {
    name: 'squirtle',
    height: 5,
    weight: 90,
    types: ['water'],
    image: 'img/pokemon.jpeg',
    locations: ['kanto starter selection'],
  },
};

const elements = {
  form: document.querySelector('#pokemonForm'),
  input: document.querySelector('#pokemonName'),
  button: document.querySelector('#searchButton'),
  status: document.querySelector('#statusMessage'),
  decision: document.querySelector('#decision'),
  locations: document.querySelector('#locations'),
  image: document.querySelector('#pokemonImage'),
};

function normalizeName(value) {
  return value.trim().replace(/\.+/g, '').replace(/\s+/g, '-').toLowerCase();
}

function formatName(value) {
  return value
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatLocations(locations) {
  if (!locations.length) {
    return 'No wild encounter locations listed.';
  }

  return locations.slice(0, 5).map(formatName).join(', ');
}

function hectogramsToPounds(weight) {
  return Math.round(weight * 0.220462 * 100) / 100;
}

function decimetersToFeet(height) {
  return Math.round(height * 0.328084 * 100) / 100;
}

function buildPokemon(rawPokemon, locations = []) {
  return {
    name: rawPokemon.name,
    height: rawPokemon.height,
    weight: rawPokemon.weight,
    types: rawPokemon.types.map((entry) => entry.type.name),
    image: rawPokemon.sprites?.other?.['official-artwork']?.front_default || rawPokemon.sprites?.front_default || 'img/pokemon.jpeg',
    locations,
  };
}

function buildFallbackPokemon(name) {
  const pokemon = fallbackPokemon[name];

  if (!pokemon) {
    return null;
  }

  return pokemon;
}

function getPetDecision(pokemon) {
  const dangerousTypes = ['fire', 'electric', 'fighting', 'poison', 'psychic', 'ghost'];
  const reasons = [];
  const pounds = hectogramsToPounds(pokemon.weight);
  const feet = decimetersToFeet(pokemon.height);

  if (pounds > 400) {
    reasons.push(`it is too heavy at ${Math.round(pounds)} pounds`);
  }

  if (feet > 7) {
    reasons.push(`it is too tall at ${Math.round(feet)} feet`);
  }

  if (pokemon.types.some((type) => dangerousTypes.includes(type))) {
    reasons.push(`its ${pokemon.types.join('/')} type is too dangerous`);
  }

  if (!reasons.length) {
    return {
      isPet: true,
      text: `${formatName(pokemon.name)} is small enough, light enough, and safe enough to be a good pet.`,
    };
  }

  return {
    isPet: false,
    text: `${formatName(pokemon.name)} would not be a good pet because ${reasons.join(' and ')}.`,
  };
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
}

function clearResults() {
  elements.decision.textContent = '';
  elements.locations.textContent = '';
  elements.image.src = 'img/pokemon.jpeg';
  elements.image.alt = 'Pokemon placeholder';
}

function renderPokemon(pokemon, sourceLabel) {
  const decision = getPetDecision(pokemon);

  elements.decision.textContent = decision.text;
  elements.locations.textContent = decision.isPet ? `Locations: ${formatLocations(pokemon.locations)}` : '';
  elements.image.src = pokemon.image;
  elements.image.alt = `${formatName(pokemon.name)} artwork`;
  setStatus(sourceLabel);
}

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

async function fetchPokemon(name) {
  const pokemonData = await fetchJson(`${apiBaseUrl}/pokemon/${encodeURIComponent(name)}`);
  const locationData = await fetchJson(pokemonData.location_area_encounters);
  const locations = locationData.map((item) => item.location_area.name);

  return buildPokemon(pokemonData, locations);
}

async function handleSearch(event) {
  event.preventDefault();

  const name = normalizeName(elements.input.value);

  if (!name) {
    clearResults();
    setStatus('Enter a Pokemon name to check.', true);
    elements.input.focus();
    return;
  }

  elements.button.disabled = true;
  setStatus('Checking pet compatibility...');

  try {
    const pokemon = await fetchPokemon(name);
    renderPokemon(pokemon, 'Live Pokemon record loaded.');
  } catch (error) {
    const pokemon = buildFallbackPokemon(name);

    if (pokemon) {
      renderPokemon(pokemon, 'Using local fallback data because PokeAPI is unavailable.');
    } else {
      clearResults();
      setStatus('Pokemon not found. Try Eevee, Pikachu, Bulbasaur, or Squirtle.', true);
    }
  } finally {
    elements.button.disabled = false;
  }
}

elements.form.addEventListener('submit', handleSearch);

const initialPokemon = new URLSearchParams(window.location.search).get('pokemon');

if (initialPokemon) {
  elements.input.value = initialPokemon;
  elements.form.requestSubmit();
}
