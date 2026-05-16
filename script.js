// ===== TMDB API CONFIGURATION =====
const API_KEY = "0cc78835ae90259a22e81d422bbd816b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";
const BACKDROP_SIZE = "/original";
const POSTER_SIZE = "/w500";

// ===== TMDB API ENDPOINTS =====
const API = {
    trending:       `${BASE_URL}/trending/movie/week?api_key=${API_KEY}`,
    nowPlaying:     `${BASE_URL}/movie/now_playing?api_key=${API_KEY}`,
    topRated:       `${BASE_URL}/movie/top_rated?api_key=${API_KEY}`,
    popular:        `${BASE_URL}/movie/popular?api_key=${API_KEY}`,
    upcoming:       `${BASE_URL}/movie/upcoming?api_key=${API_KEY}`,
    genreList:      `${BASE_URL}/genre/movie/list?api_key=${API_KEY}`,
    discover: (genreId) => `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=${genreId}&sort_by=popularity.desc`,
    movieDetails: (id) => `${BASE_URL}/movie/${id}?api_key=${API_KEY}&append_to_response=credits,videos`,
    search: (query) => `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`,
};

// Genre IDs for the sections the user wants
const GENRE_SECTIONS = [
    { id: 28,    name: "Action" },
    { id: 27,    name: "Horror" },
    { id: 10749, name: "Romance" },
    { id: 53,    name: "Thriller" },
    { id: 878,   name: "Sci-Fi" },
    { id: 35,    name: "Comedy" },
    { id: 18,    name: "Drama" },
    { id: 16,    name: "Animation" },
    { id: 99,    name: "Documentary" },
    { id: 10752, name: "War" },
    { id: 9648,  name: "Mystery" },
    { id: 14,    name: "Fantasy" },
];

// Genre map (populated from API)
let genreMap = {};


// ===== UTILITY FUNCTIONS =====
async function fetchData(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (err) {
        console.error("Fetch error:", err);
        return null;
    }
}

function getBackdropURL(path) {
    return path ? `${IMG_BASE}${BACKDROP_SIZE}${path}` : "";
}

function getPosterURL(path) {
    return path ? `${IMG_BASE}${POSTER_SIZE}${path}` : "";
}

function truncate(str, maxLen) {
    if (!str) return "";
    return str.length > maxLen ? str.substring(0, maxLen) + "…" : str;
}

function getGenreNames(genreIds) {
    if (!genreIds) return [];
    return genreIds.map(id => genreMap[id]).filter(Boolean);
}


// ===== NAVBAR SCROLL EFFECT =====
const navbar = document.getElementById("navbar");
window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 50);
});


// ===== HERO SECTION =====
async function initHero() {
    const data = await fetchData(API.nowPlaying);
    if (!data || !data.results || data.results.length === 0) return;

    // Pick a random movie from the first 10 for variety
    const movies = data.results.filter(m => m.backdrop_path);
    const movie = movies[Math.floor(Math.random() * Math.min(10, movies.length))];

    const heroBackdrop = document.getElementById("hero-backdrop");
    const heroTitle = document.getElementById("hero-title");
    const heroDescription = document.getElementById("hero-description");
    const heroRating = document.getElementById("hero-rating");
    const heroYear = document.getElementById("hero-year");

    heroBackdrop.style.backgroundImage = `url(${getBackdropURL(movie.backdrop_path)})`;
    heroTitle.textContent = movie.title || movie.name;
    heroDescription.textContent = movie.overview;
    heroRating.textContent = `${Math.round(movie.vote_average * 10)}% Match`;
    heroYear.textContent = (movie.release_date || "").split("-")[0];

    // Play button opens trailer search / More Info opens modal
    document.getElementById("hero-play-btn").addEventListener("click", () => {
        openTrailer(movie.id);
    });
    document.getElementById("hero-info-btn").addEventListener("click", () => {
        openModal(movie.id);
    });
}


// ===== TOP 10 TRENDING SECTION =====
async function initTrending() {
    const container = document.getElementById("trending-posters");
    showSkeletons(container, 10, "skeleton-top10");

    const data = await fetchData(API.trending);
    container.innerHTML = "";
    if (!data || !data.results) return;

    const top10 = data.results.slice(0, 10);
    top10.forEach((movie, index) => {
        const card = document.createElement("div");
        card.className = "top-10-card";
        card.innerHTML = `
            <span class="top-10-number">${index + 1}</span>
            <img class="top-10-poster" src="${getPosterURL(movie.poster_path)}" alt="${movie.title || movie.name}" loading="lazy">
        `;
        card.addEventListener("click", () => openModal(movie.id));
        container.appendChild(card);
    });

    // Setup arrows
    setupArrows("trending-left-arrow", "trending-right-arrow", container);
}


// ===== GENRE ROWS =====
async function initGenreRows() {
    // First fetch genre list to build the map
    const genreData = await fetchData(API.genreList);
    if (genreData && genreData.genres) {
        genreData.genres.forEach(g => { genreMap[g.id] = g.name; });
    }

    const parentContainer = document.getElementById("genre-rows-container");

    // Also add "Popular on Netflix" and "Top Rated" as special rows
    const specialRows = [
        { url: API.popular,   title: "Popular on Netflix" },
        { url: API.topRated,  title: "Top Rated" },
        { url: API.upcoming,  title: "Upcoming" },
    ];

    // Create special rows first
    for (const row of specialRows) {
        await createMovieRow(parentContainer, row.title, row.url);
    }

    // Create genre-based rows
    for (const genre of GENRE_SECTIONS) {
        await createMovieRow(parentContainer, `${genre.name} Movies`, API.discover(genre.id));
    }
}

async function createMovieRow(parent, title, url) {
    const sectionId = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // Create section HTML
    const section = document.createElement("section");
    section.className = "movie-row";
    section.id = `row-${sectionId}`;
    section.innerHTML = `
        <h2 class="row-title">${title}</h2>
        <div class="row-container">
            <button class="row-arrow row-arrow-left" aria-label="Scroll left" id="arrow-left-${sectionId}">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div class="row-posters" id="posters-${sectionId}"></div>
            <button class="row-arrow row-arrow-right" aria-label="Scroll right" id="arrow-right-${sectionId}">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M9 18l6-6-6-6"/></svg>
            </button>
        </div>
    `;
    parent.appendChild(section);

    const postersContainer = document.getElementById(`posters-${sectionId}`);
    showSkeletons(postersContainer, 8, "skeleton-card");

    const data = await fetchData(url);
    postersContainer.innerHTML = "";
    if (!data || !data.results) return;

    data.results.forEach(movie => {
        if (!movie.backdrop_path) return;
        const card = createMovieCard(movie);
        postersContainer.appendChild(card);
    });

    setupArrows(`arrow-left-${sectionId}`, `arrow-right-${sectionId}`, postersContainer);
}

function createMovieCard(movie) {
    const card = document.createElement("div");
    card.className = "movie-card";

    const genres = getGenreNames(movie.genre_ids).slice(0, 3);
    const year = (movie.release_date || "").split("-")[0];
    const match = Math.round(movie.vote_average * 10);

    card.innerHTML = `
        <img src="${getPosterURL(movie.backdrop_path)}" alt="${movie.title || movie.name}" loading="lazy">
        <div class="movie-card-info">
            <div class="card-buttons">
                <button class="card-circle-btn play-btn" aria-label="Play">
                    <svg width="16" height="16" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                </button>
                <button class="card-circle-btn" aria-label="Add to list">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </button>
                <button class="card-circle-btn" aria-label="Like">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
                </button>
                <button class="card-circle-btn card-info-btn" aria-label="More info">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
                </button>
            </div>
            <div class="card-meta">
                <span class="card-match">${match}% Match</span>
                <span class="card-year">${year}</span>
            </div>
            <div class="card-title">${movie.title || movie.name}</div>
            <div class="card-genres">
                ${genres.map(g => `<span class="card-genre-tag">${g}</span>`).join("")}
            </div>
        </div>
    `;

    // Click on card opens modal
    card.addEventListener("click", () => openModal(movie.id));

    return card;
}


// ===== SKELETON LOADERS =====
function showSkeletons(container, count, className) {
    container.innerHTML = "";
    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement("div");
        skeleton.className = `skeleton ${className}`;
        container.appendChild(skeleton);
    }
}


// ===== ARROW SCROLL =====
function setupArrows(leftId, rightId, container) {
    const leftBtn = document.getElementById(leftId);
    const rightBtn = document.getElementById(rightId);
    if (!leftBtn || !rightBtn) return;

    const scrollAmount = container.clientWidth * 0.75;

    leftBtn.addEventListener("click", () => {
        container.scrollBy({ left: -scrollAmount, behavior: "smooth" });
    });
    rightBtn.addEventListener("click", () => {
        container.scrollBy({ left: scrollAmount, behavior: "smooth" });
    });
}


// ===== MOVIE DETAIL MODAL =====
const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");

async function openModal(movieId) {
    const data = await fetchData(API.movieDetails(movieId));
    if (!data) return;

    // Populate modal
    const backdropImg = document.getElementById("modal-backdrop");
    backdropImg.src = getBackdropURL(data.backdrop_path);
    backdropImg.alt = data.title;

    document.getElementById("modal-rating").textContent = `${Math.round(data.vote_average * 10)}% Match`;
    document.getElementById("modal-year").textContent = (data.release_date || "").split("-")[0];
    document.getElementById("modal-runtime").textContent = data.runtime ? `${Math.floor(data.runtime / 60)}h ${data.runtime % 60}m` : "";
    document.getElementById("modal-description").textContent = data.overview;
    document.getElementById("modal-genres").textContent = data.genres ? data.genres.map(g => g.name).join(", ") : "";
    document.getElementById("modal-vote-avg").textContent = data.vote_average ? data.vote_average.toFixed(1) + " / 10" : "";
    document.getElementById("modal-popularity").textContent = data.popularity ? Math.round(data.popularity).toLocaleString() : "";

    // Play button in modal
    document.getElementById("modal-play-btn").onclick = () => openTrailer(movieId);

    // Show modal
    modalOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalOverlay.classList.remove("active");
    document.body.style.overflow = "";
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
});


// ===== TRAILER HANDLER =====
async function openTrailer(movieId) {
    const data = await fetchData(API.movieDetails(movieId));
    if (!data || !data.videos || !data.videos.results) return;

    const trailer = data.videos.results.find(v => v.type === "Trailer" && v.site === "YouTube")
                 || data.videos.results.find(v => v.site === "YouTube");

    if (trailer) {
        window.open(`https://www.youtube.com/watch?v=${trailer.key}`, "_blank");
    } else {
        alert("No trailer available for this title.");
    }
}


// ===== PAGE ROUTING (SHOW/HIDE SECTIONS) =====
const heroSection = document.getElementById("hero-section");
const mainContent = document.getElementById("main-content");
const searchResultsSection = document.getElementById("search-results-section");
const genreResultsSection = document.getElementById("genre-results-section");

function showMain() {
    heroSection.style.display = "flex";
    mainContent.style.display = "block";
    searchResultsSection.style.display = "none";
    genreResultsSection.style.display = "none";
}

function showSearch() {
    heroSection.style.display = "none";
    mainContent.style.display = "none";
    searchResultsSection.style.display = "block";
    genreResultsSection.style.display = "none";
}

function showGenre() {
    heroSection.style.display = "none";
    mainContent.style.display = "none";
    searchResultsSection.style.display = "none";
    genreResultsSection.style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.getElementById("nav-home").addEventListener("click", (e) => {
    e.preventDefault();
    showMain();
});

// ===== SEARCH FUNCTIONALITY =====
const searchContainer = document.getElementById("search-container");
const searchBtn = document.getElementById("search-btn");
const searchInput = document.getElementById("search-input");
const searchClearBtn = document.getElementById("search-clear-btn");
const searchResultsGrid = document.getElementById("search-results-grid");
let searchTimeout = null;

searchBtn.addEventListener("click", () => {
    searchContainer.classList.add("active");
    searchInput.focus();
});

document.addEventListener("click", (e) => {
    if (!searchContainer.contains(e.target) && searchInput.value === "") {
        searchContainer.classList.remove("active");
    }
});

searchClearBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.focus();
    showMain();
});

searchInput.addEventListener("input", (e) => {
    const query = e.target.value.trim();
    if (query.length > 0) {
        showSearch();
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            fetchSearchResults(query);
        }, 500); // Debounce
    } else {
        showMain();
    }
});

async function fetchSearchResults(query) {
    document.getElementById("search-results-title").textContent = `Search Results for "${query}"`;
    showSkeletons(searchResultsGrid, 12, "skeleton-card");

    const data = await fetchData(API.search(query));
    searchResultsGrid.innerHTML = "";

    if (!data || !data.results || data.results.length === 0) {
        searchResultsGrid.innerHTML = "<p>No movies found.</p>";
        return;
    }

    data.results.forEach(movie => {
        if (!movie.backdrop_path && !movie.poster_path) return;
        const card = createMovieCard(movie);
        searchResultsGrid.appendChild(card);
    });
}

// ===== GENRE MENU DROPDOWN =====
function initGenresDropdown() {
    const genresList = document.getElementById("genres-list");
    GENRE_SECTIONS.forEach(genre => {
        const link = document.createElement("a");
        link.href = "#";
        link.className = "genre-link";
        link.textContent = genre.name;
        link.addEventListener("click", (e) => {
            e.preventDefault();
            loadGenrePage(genre.name, API.discover(genre.id));
            document.querySelector('.genres-dropdown').style.visibility = 'hidden';
            setTimeout(() => { document.querySelector('.genres-dropdown').style.visibility = ''; }, 300);
        });
        genresList.appendChild(link);
    });

    document.querySelectorAll(".genres-featured-list .genre-link").forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const category = link.getAttribute("data-category");
            let url = "";
            let title = link.textContent;
            switch(category) {
                case "popular": url = API.popular; break;
                case "top_rated": url = API.topRated; break;
                case "upcoming": url = API.upcoming; break;
                case "now_playing": url = API.nowPlaying; break;
                case "trending": url = API.trending; break;
            }
            if (url) {
                loadGenrePage(title, url);
                document.querySelector('.genres-dropdown').style.visibility = 'hidden';
                setTimeout(() => { document.querySelector('.genres-dropdown').style.visibility = ''; }, 300);
            }
        });
    });
    
    document.getElementById("genre-back-btn").addEventListener("click", showMain);
}

async function loadGenrePage(title, url) {
    showGenre();
    document.getElementById("genre-results-title").textContent = title;
    const grid = document.getElementById("genre-results-grid");
    showSkeletons(grid, 12, "skeleton-card");

    const data = await fetchData(url);
    grid.innerHTML = "";

    if (!data || !data.results) return;

    data.results.forEach(movie => {
        if (!movie.backdrop_path && !movie.poster_path) return;
        // ensure poster path fallback since backdrop might be missing for some
        if(!movie.backdrop_path) movie.backdrop_path = movie.poster_path;
        const card = createMovieCard(movie);
        grid.appendChild(card);
    });
}

// ===== INITIALIZE APP =====
async function init() {
    initGenresDropdown();
    await Promise.all([
        initHero(),
        initTrending(),
    ]);
    await initGenreRows();
}

document.addEventListener("DOMContentLoaded", init);
