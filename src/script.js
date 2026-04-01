const audioPlayer = document.getElementById("audio-player");
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const playlistContainer = document.getElementById("playlist");
const playlistLoading = document.getElementById("playlist-loading");
const playlistEmpty = document.getElementById("playlist-empty");
const trackCountEl = document.getElementById("track-count");

const albumArt = document.getElementById("album-art");
const trackTitle = document.getElementById("track-title");
const trackArtist = document.getElementById("track-artist");
const trackAlbum = document.getElementById("track-album");
const playingIndicator = document.getElementById("playing-indicator");

const playPauseBtn = document.getElementById("play-pause-btn");
const playIcon = document.getElementById("play-icon");
const pauseIcon = document.getElementById("pause-icon");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const shuffleBtn = document.getElementById("shuffle-btn");
const repeatBtn = document.getElementById("repeat-btn");

const progressBar = document.getElementById("progress-bar");
const progressFill = document.getElementById("progress-fill");
const currentTimeEl = document.getElementById("current-time");
const durationEl = document.getElementById("duration");

const volumeSlider = document.getElementById("volume-slider");
const volumeValue = document.getElementById("volume-value");
const muteBtn = document.getElementById("mute-btn");
const volumeIcon = document.getElementById("volume-icon");
const muteIcon = document.getElementById("mute-icon");

const genreButtons = document.querySelectorAll(".genre-btn");
const visualizer = document.getElementById("visualizer");

// Application State

let playlist = [];
let currentTrackIndex = 0;
let isPlaying = false;
let isShuffle = false;
let repeatMode = "none"; // 'none', 'all', 'one'
let previousVolume = 70;

const CORS_PROXY = "https://corsproxy.io/?";
const DEEZER_API = "https://api.deezer.com";

// API Functions

async function searchTracks(query) {
  try {
    showLoading();

    const encodedQuery = encodeURIComponent(query);
    const url = `${CORS_PROXY}${DEEZER_API}/search?q=${encodedQuery}&limit=25`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.data && data.data.length > 0) {
      // Filter tracks that have preview URLs
      const tracksWithPreviews = data.data.filter((track) => track.preview);
      return tracksWithPreviews;
    }

    return [];
  } catch (error) {
    console.error("Error fetching tracks:", error);
    // Return fallback demo tracks if API fails
    return getFallbackTracks();
  }
}

/**
 * Get fallback demo tracks if API fails
 * @returns {Array} - Array of demo track objects
 */
function getFallbackTracks() {
  return [
    {
      id: 1,
      title: "API Connection Issue",
      artist: { name: "Please try again later" },
      album: {
        title: "Demo Mode",
        cover_medium:
          'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%234C1D95" width="100" height="100"/%3E%3Ctext x="50" y="55" text-anchor="middle" fill="white" font-size="30"%3E🎵%3C/text%3E%3C/svg%3E',
      },
      preview: null,
      duration: 30,
    },
  ];
}

// UI Update Functions

/**
 * Show loading state in playlist
 */
function showLoading() {
  playlistLoading.classList.remove("hidden");
  playlistEmpty.classList.add("hidden");

  // Clear existing track items
  const existingTracks = playlistContainer.querySelectorAll(".track-item");
  existingTracks.forEach((track) => track.remove());
}

/**
 * Hide loading state
 */
function hideLoading() {
  playlistLoading.classList.add("hidden");
}

/**
 * Render playlist tracks to DOM
 */
function renderPlaylist() {
  hideLoading();

  // Clear existing track items
  const existingTracks = playlistContainer.querySelectorAll(".track-item");
  existingTracks.forEach((track) => track.remove());

  if (playlist.length === 0) {
    playlistEmpty.classList.remove("hidden");
    trackCountEl.textContent = "0 tracks";
    return;
  }

  playlistEmpty.classList.add("hidden");
  trackCountEl.textContent = `${playlist.length} tracks`;

  playlist.forEach((track, index) => {
    const trackElement = createTrackElement(track, index);
    playlistContainer.appendChild(trackElement);
  });
}

function createTrackElement(track, index) {
  const div = document.createElement("div");
  div.className = `track-item flex items-center gap-4 p-4 rounded-xl cursor-pointer hover:bg-white/10 transition-all ${
    index === currentTrackIndex ? "active" : ""
  }`;
  div.dataset.index = index;

  div.innerHTML = `
                <div class="relative w-12 h-12 flex-shrink-0">
                    <img 
                        src="${track.album.cover_medium || track.album.cover_small || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%234C1D95" width="100" height="100"/%3E%3Ctext x="50" y="55" text-anchor="middle" fill="white" font-size="30"%3E🎵%3C/text%3E%3C/svg%3E'}" 
                        alt="${track.title}" 
                        class="w-full h-full object-cover rounded-lg"
                    >
                    <div class="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        <span class="text-xl">${index === currentTrackIndex && isPlaying ? "⏸️" : "▶️"}</span>
                    </div>
                </div>
                <div class="flex-1 min-w-0">
                    <h4 class="font-medium truncate ${index === currentTrackIndex ? "text-violet-400" : "text-white"}">${track.title}</h4>
                    <p class="text-sm text-gray-400 truncate">${track.artist.name}</p>
                </div>
                <span class="text-sm text-gray-500">${formatTime(track.duration)}</span>
            `;

  // Add click event listener
  div.addEventListener("click", () => {
    if (index === currentTrackIndex && isPlaying) {
      pauseTrack();
    } else {
      playTrack(index);
    }
  });

  return div;
}

/**
//  * Update now playing display
//  * @param {object} track - Track object
//  */
function updateNowPlaying(track) {
  // Update album art with spinning animation
  albumArt.src =
    track.album.cover_big ||
    track.album.cover_medium ||
    track.album.cover_small ||
    'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%234C1D95" width="100" height="100"/%3E%3Ccircle cx="50" cy="50" r="30" fill="%238B5CF6" opacity="0.5"/%3E%3Ccircle cx="50" cy="50" r="15" fill="%23EC4899" opacity="0.5"/%3E%3Ctext x="50" y="55" text-anchor="middle" fill="white" font-size="20"%3E🎵%3C/text%3E%3C/svg%3E';
  albumArt.alt = track.title;

  // Update track info
  trackTitle.textContent = track.title;
  trackArtist.textContent = track.artist.name;
  trackAlbum.innerHTML = `<span>💿</span> <span>${track.album.title}</span>`;

  // Update document title
  document.title = `🎵 ${track.title} - ${track.artist.name}`;

  // Update active track in playlist
  updateActiveTrackInPlaylist();
}

/**
 * Update active track styling in playlist
 */
function updateActiveTrackInPlaylist() {
  const trackItems = playlistContainer.querySelectorAll(".track-item");
  trackItems.forEach((item, index) => {
    if (index === currentTrackIndex) {
      item.classList.add("active");
      item.querySelector("h4").classList.add("text-violet-400");
      item.querySelector("h4").classList.remove("text-white");
    } else {
      item.classList.remove("active");
      item.querySelector("h4").classList.remove("text-violet-400");
      item.querySelector("h4").classList.add("text-white");
    }
  });
}

// Audio Control Functions

/**
 * Play a track by index
 * @param {number} index - Track index
 */
function playTrack(index) {
  if (playlist.length === 0) return;

  // Validate index
  if (index < 0) index = playlist.length - 1;
  if (index >= playlist.length) index = 0;

  currentTrackIndex = index;
  const track = playlist[currentTrackIndex];

  // Check if track has preview URL
  if (!track.preview) {
    console.warn("Track has no preview URL");
    nextTrack();
    return;
  }

  // Set audio source and play
  audioPlayer.src = track.preview;
  audioPlayer
    .play()
    .then(() => {
      isPlaying = true;
      updatePlayPauseUI();
      updateNowPlaying(track);
      startVisualizer();
    })
    .catch((error) => {
      console.error("Error playing track:", error);
    });
}

/**
 * Pause current track
 */
function pauseTrack() {
  audioPlayer.pause();
  isPlaying = false;
  updatePlayPauseUI();
  stopVisualizer();
}

/**
 * Toggle play/pause
 */
function togglePlayPause() {
  if (playlist.length === 0) return;

  if (isPlaying) {
    pauseTrack();
  } else {
    if (audioPlayer.src) {
      audioPlayer
        .play()
        .then(() => {
          isPlaying = true;
          updatePlayPauseUI();
          startVisualizer();
        })
        .catch((error) => console.error("Error playing:", error));
    } else {
      playTrack(0);
    }
  }
}

/**
 * Play next track
 */
function nextTrack() {
  if (playlist.length === 0) return;

  let nextIndex;

  if (isShuffle) {
    // Get random index different from current
    do {
      nextIndex = Math.floor(Math.random() * playlist.length);
    } while (nextIndex === currentTrackIndex && playlist.length > 1);
  } else {
    nextIndex = currentTrackIndex + 1;
    if (nextIndex >= playlist.length) {
      nextIndex = repeatMode !== "none" ? 0 : currentTrackIndex;
      if (repeatMode === "none") {
        pauseTrack();
        return;
      }
    }
  }

  playTrack(nextIndex);
}

/**
 * Play previous track
 */
function prevTrack() {
  if (playlist.length === 0) return;

  // If more than 3 seconds into song, restart it
  if (audioPlayer.currentTime > 3) {
    audioPlayer.currentTime = 0;
    return;
  }

  let prevIndex = currentTrackIndex - 1;
  if (prevIndex < 0) {
    prevIndex = repeatMode !== "none" ? playlist.length - 1 : 0;
  }

  playTrack(prevIndex);
}

/**
 * Update play/pause button UI
 */
function updatePlayPauseUI() {
  if (isPlaying) {
    playIcon.classList.add("hidden");
    pauseIcon.classList.remove("hidden");
    albumArt.classList.remove("paused");
    playingIndicator.classList.remove("hidden");
  } else {
    playIcon.classList.remove("hidden");
    pauseIcon.classList.add("hidden");
    albumArt.classList.add("paused");
    playingIndicator.classList.add("hidden");
  }
}

// Progress Bar Functions

/**
 * Update progress bar based on audio time
 */
function updateProgress() {
  if (audioPlayer.duration) {
    const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
    progressBar.value = progress;
    progressFill.style.width = `${progress}%`;
    currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
  }
}

/**
 * Seek to position in track
 * @param {number} value - Progress value (0-100)
 */
function seekTo(value) {
  if (audioPlayer.duration) {
    const time = (value / 100) * audioPlayer.duration;
    audioPlayer.currentTime = time;
    progressFill.style.width = `${value}%`;
  }
}

//  seconds to MM:SS

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// Volume Control

function setVolume(value) {
  audioPlayer.volume = value / 100;
  volumeValue.textContent = `${value}%`;
  volumeSlider.value = value;

  // Update icon based on volume level
  if (value === 0) {
    volumeIcon.classList.add("hidden");
    muteIcon.classList.remove("hidden");
  } else {
    volumeIcon.classList.remove("hidden");
    muteIcon.classList.add("hidden");
  }
}

/**
 * Toggle mute
 */
function toggleMute() {
  if (audioPlayer.volume > 0) {
    previousVolume = audioPlayer.volume * 100;
    setVolume(0);
  } else {
    setVolume(previousVolume || 70);
  }
}

// Shuffle & Repeat Functions

/**
 * Toggle shuffle mode
 */
function toggleShuffle() {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle("text-violet-400", isShuffle);
  shuffleBtn.classList.toggle("text-gray-400", !isShuffle);
}

/**
 * Toggle repeat mode
 */
function toggleRepeat() {
  const modes = ["none", "all", "one"];
  const currentIndex = modes.indexOf(repeatMode);
  repeatMode = modes[(currentIndex + 1) % modes.length];

  // Update button appearance
  switch (repeatMode) {
    case "none":
      repeatBtn.classList.remove("text-violet-400");
      repeatBtn.classList.add("text-gray-400");
      repeatBtn.innerHTML = `
                        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                        </svg>
                    `;
      break;
    case "all":
      repeatBtn.classList.add("text-violet-400");
      repeatBtn.classList.remove("text-gray-400");
      break;
    case "one":
      repeatBtn.innerHTML = `
                        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                        </svg>
                        <span class="absolute text-xs font-bold">1</span>
                    `;
      break;
  }
}

// Visualizer Functions


//  * Start visualizer animation

function startVisualizer() {
  // Create visualizer bars if not exist
  if (visualizer.children.length === 0) {
    for (let i = 0; i < 20; i++) {
      const bar = document.createElement("div");
      bar.className =
        "visualizer-bar w-2 bg-gradient-to-t from-violet-500 to-pink-500 rounded-full";
      bar.style.height = "4px";
      visualizer.appendChild(bar);
    }
  }

  animateVisualizer();
}
//  Animate visualizer bars

function animateVisualizer() {
  if (!isPlaying) return;

  const bars = visualizer.querySelectorAll(".visualizer-bar");
  bars.forEach((bar) => {
    const height = Math.random() * 40 + 4;
    bar.style.height = `${height}px`;
  });

  requestAnimationFrame(() => setTimeout(animateVisualizer, 100));
}
//  Stop visualizer animation

function stopVisualizer() {
  const bars = visualizer.querySelectorAll(".visualizer-bar");
  bars.forEach((bar) => {
    bar.style.height = "4px";
  });
}

// Search Function

// Handle search

async function handleSearch() {
  const query = searchInput.value.trim();

  if (!query) {
    searchInput.focus();
    return;
  }

  // Fetch tracks from API
  const tracks = await searchTracks(query);

  // Update playlist
  playlist = tracks;
  currentTrackIndex = 0;

  // Render playlist
  renderPlaylist();

  // Auto-play first track if available
  if (playlist.length > 0 && playlist[0].preview) {
    playTrack(0);
  }
}

// Event Listeners

// Search events
searchBtn.addEventListener("click", handleSearch);
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") handleSearch();
});

// Playback control events
playPauseBtn.addEventListener("click", togglePlayPause);
prevBtn.addEventListener("click", prevTrack);
nextBtn.addEventListener("click", nextTrack);
shuffleBtn.addEventListener("click", toggleShuffle);
repeatBtn.addEventListener("click", toggleRepeat);

// Progress bar events
progressBar.addEventListener("input", (e) => {
  seekTo(e.target.value);
});

// Volume control events
volumeSlider.addEventListener("input", (e) => {
  setVolume(e.target.value);
});
muteBtn.addEventListener("click", toggleMute);

// Audio player events
audioPlayer.addEventListener("timeupdate", updateProgress);

audioPlayer.addEventListener("loadedmetadata", () => {
  durationEl.textContent = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener("ended", () => {
  if (repeatMode === "one") {
    audioPlayer.currentTime = 0;
    audioPlayer.play();
  } else {
    nextTrack();
  }
});

audioPlayer.addEventListener("error", (e) => {
  console.error("Audio error:", e);
  // Try next track on error
  setTimeout(nextTrack, 1000);
});

// Genre button events
genreButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const genre = btn.dataset.genre;
    searchInput.value = genre;
    handleSearch();
  });
});

// Initialize Application

function init() {
  console.log("🎵 Dave Player initialized!");

  // Set initial volume
  setVolume(70);

  // Create visualizer bars
  startVisualizer();
  stopVisualizer();

  // Focus search input
  searchInput.focus();

  // Load default tracks (trending)
  searchInput.value = "top hits 2024";
  handleSearch();
}

// Start the application
document.addEventListener("DOMContentLoaded", init);

// Fallback for scripts loaded after DOM
if (
  document.readyState === "complete" ||
  document.readyState === "interactive"
) {
  init();
}
