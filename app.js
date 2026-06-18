// GlowPlay - Spotify Reborn Client Controller
document.addEventListener("DOMContentLoaded", () => {
  // --- STATE SYSTEM ---
  const state = {
    allSongs: typeof SONGS_DATA !== 'undefined' ? SONGS_DATA : [],
    queue: [],
    queueIndex: -1,

    // User Session details
    currentUser: null,
    playlists: {},
    favorites: [],
    recentPlays: [],

    currentView: "home",
    activeChip: "all",
    searchQuery: "",
    shuffle: false,
    repeat: "off",
    volume: 0.85,
    isMuted: false,
    songToAddPlaylist: null
  };
  const AVATAR_SEEDS = ["GlowUser", "CyberBot", "AcousticTuned", "RetroWave", "ChillhopCat", "TechSamurai"];
  // --- DOM ELEMENT CACHE ---
  const el = {
    authContainer: document.getElementById("auth-container"),
    tabLoginBtn: document.getElementById("tab-login-btn"),
    tabRegisterBtn: document.getElementById("tab-register-btn"),
    formLogin: document.getElementById("form-login"),
    formRegister: document.getElementById("form-register"),
    loginEmail: document.getElementById("login-email"),
    loginPass: document.getElementById("login-password"),
    loginError: document.getElementById("login-error"),
    registerUser: document.getElementById("register-username"),
    registerEmail: document.getElementById("register-email"),
    registerPass: document.getElementById("register-password"),
    registerConfirmPass: document.getElementById("register-confirm-password"),
    registerError: document.getElementById("register-error"),
    btnSubmitLogin: document.getElementById("btn-submit-login"),
    btnSubmitRegister: document.getElementById("btn-submit-register"),
    authGuestLink: document.getElementById("auth-guest-link"),
    mainAppContainer: document.getElementById("main-app-container"),
    // Sidebar Profile
    userProfileWidget: document.getElementById("user-profile-widget"),
    sidebarAvatar: document.getElementById("sidebar-avatar"),
    sidebarUsername: document.getElementById("sidebar-username"),
    profileMenuTrigger: document.getElementById("profile-menu-trigger"),
    profileDropdown: document.getElementById("profile-dropdown"),
    menuViewProfile: document.getElementById("menu-view-profile"),
    menuLogout: document.getElementById("menu-logout"),
    // View Areas
    songsList: document.getElementById("songs-list"),
    playlistsList: document.getElementById("playlists-list"),
    currentViewTitle: document.getElementById("current-view-title"),
    globalSearch: document.getElementById("global-search"),
    genreFilters: document.getElementById("genre-filters"),

    // Recents Layout
    homeRecentsSection: document.getElementById("home-recents-section"),
    recentsCardsList: document.getElementById("recents-cards-list"),
    recentsShowAll: document.getElementById("recents-show-all"),
    // Now Playing Detail Card (Right Sidebar)
    panelRight: document.querySelector(".panel-right"),
    nowPlayingHeaderTitle: document.getElementById("nowplaying-header-title"),
    panelCloseSpotify: document.querySelector(".panel-close-spotify"),
    nowPlayingArt: document.getElementById("nowplaying-art"),
    nowPlayingTitle: document.getElementById("nowplaying-title"),
    nowPlayingArtist: document.getElementById("nowplaying-artist"),
    nowPlayingShareBtn: document.getElementById("nowplaying-share-btn"),
    nowPlayingFavBtn: document.getElementById("nowplaying-fav-btn"),
    // About the Artist Card
    artistCardBg: document.getElementById("artist-card-bg"),
    artistCardName: document.getElementById("artist-card-name"),
    artistCardBio: document.getElementById("artist-card-bio"),
    // Visualizer Canvas
    visualizerCanvas: document.getElementById("visualizer-canvas"),
    visualizerMode: document.getElementById("visualizer-mode"),
    // Queue Panel
    queueList: document.getElementById("queue-list"),
    btnClearQueue: document.getElementById("btn-clear-queue"),
    // Player Bar Controls (Bottom)
    playerThumb: document.getElementById("player-thumb"),
    playerTitle: document.getElementById("player-title"),
    playerArtist: document.getElementById("player-artist"),
    playerFavBtn: document.getElementById("player-fav-btn"),
    playerDownloadBtn: document.getElementById("player-download-btn"),
    playerPlayBtn: document.getElementById("player-btn-play"),
    playIcon: document.getElementById("play-icon"),
    playerPrevBtn: document.getElementById("player-btn-prev"),
    playerNextBtn: document.getElementById("player-btn-next"),
    playerShuffleBtn: document.getElementById("player-btn-shuffle"),
    playerRepeatBtn: document.getElementById("player-btn-repeat"),
    playerQueueToggle: document.getElementById("player-btn-queue-toggle"),
    // Sliders
    timeCurrent: document.getElementById("time-current"),
    timeDuration: document.getElementById("time-duration"),
    progressSlider: document.getElementById("progress-slider"),
    progressFill: document.getElementById("progress-fill"),
    progressHandle: document.getElementById("progress-handle"),
    volumeIconBtn: document.getElementById("volume-icon-btn"),
    volumeIcon: document.getElementById("volume-icon"),
    volumeSlider: document.getElementById("volume-slider"),
    volumeFill: document.getElementById("volume-fill"),
    volumeHandle: document.getElementById("volume-handle"),
    // Modals
    modalPlaylistCreate: document.getElementById("modal-playlist-create"),
    btnNewPlaylist: document.getElementById("btn-new-playlist"),
    playlistNameInput: document.getElementById("playlist-name-input"),
    btnPlaylistCreateSave: document.getElementById("btn-playlist-create-save"),

    modalPlaylistAddSong: document.getElementById("modal-playlist-add-song"),
    modalPlaylistList: document.getElementById("modal-playlist-list"),
    // Settings Modal
    modalUserSettings: document.getElementById("modal-user-settings"),
    avatarChoicesList: document.getElementById("avatar-choices-list"),
    settingsUsername: document.getElementById("settings-username"),
    settingsPassword: document.getElementById("settings-password"),
    btnSaveSettings: document.getElementById("btn-save-settings"),

    statPlaylistsCount: document.getElementById("stat-playlists-count"),
    statFavoritesCount: document.getElementById("stat-favorites-count"),
    statRecentCount: document.getElementById("stat-recent-count"),
    // Navigation items
    navHome: document.getElementById("nav-home"),
    navFavorites: document.getElementById("nav-favorites"),
    navRecent: document.getElementById("nav-recent"),
    // Notifications
    toastContainer: document.getElementById("toast-container")
  };
  const canvasCtx = el.visualizerCanvas.getContext("2d");
  let visualizerAnimFrame = null;
  let selectedAvatarChoice = "";
  // --- INITIALIZATION ---
  checkActiveSession();
  setupEventListeners();
  startVisualizer();
  // --- USER SESSION TRACKING ---
  function checkActiveSession() {
    const activeSession = localStorage.getItem("glowplay_logged_user");
    if (activeSession) {
      const user = JSON.parse(activeSession);
      loginUserSession(user);
    } else {
      el.authContainer.style.display = "flex";
      el.mainAppContainer.style.display = "none";
    }
  }
  function loginUserSession(user) {
    state.currentUser = user;
    loadUserData(user.id);
    updateUserProfileUI();

    el.authContainer.style.display = "none";
    el.mainAppContainer.style.display = "grid";

    initPlayerBar();
    renderPlaylistsList();
    selectView("home");
    renderQueue();
    // Default load Atif Aslam - Tere Liye
    const defaultTrack = state.allSongs.find(s => s.id === "song-atif-aslam-2") || state.allSongs[0];
    if (defaultTrack) {
      loadTrackMetadataOnly(defaultTrack);
    }
    showToast(`Logged in as ${user.username}`);
  }
  function loadUserData(userId) {
    try {
      const plData = localStorage.getItem(`glowplay_playlists_${userId}`);
      state.playlists = plData ? JSON.parse(plData) : {
        "playlist_default": {
          name: "Bollywood Classics",
          songIds: ["song-atif-aslam-2", "song-arijit-singh-1", "song-aima-baig-1"]
        }
      };

      const favData = localStorage.getItem(`glowplay_favorites_${userId}`);
      state.favorites = favData ? JSON.parse(favData) : ["song-atif-aslam-2"];

      const recData = localStorage.getItem(`glowplay_recent_${userId}`);
      state.recentPlays = recData ? JSON.parse(recData) : ["song-atif-aslam-2", "song-atif-aslam-1", "song-arijit-singh-1", "song-aima-baig-1", "song-karan-aujla-1", "song-weeknd-1"];
    } catch (e) {
      console.error("Failed to load user session states", e);
    }
  }
  function saveUserData() {
    if (!state.currentUser) return;
    const userId = state.currentUser.id;
    localStorage.setItem(`glowplay_playlists_${userId}`, JSON.stringify(state.playlists));
    localStorage.setItem(`glowplay_favorites_${userId}`, JSON.stringify(state.favorites));
    localStorage.setItem(`glowplay_recent_${userId}`, JSON.stringify(state.recentPlays));
  }
  function updateUserProfileUI() {
    if (!state.currentUser) return;
    el.sidebarUsername.textContent = state.currentUser.username;
    el.sidebarAvatar.style.backgroundImage = `url('https://api.dicebear.com/7.x/bottts/svg?seed=${state.currentUser.avatar}')`;

    if (state.currentUser.id === "guest") {
      el.sidebarUsername.textContent = "Guest Session";
      el.sidebarAvatar.style.backgroundImage = `url('https://api.dicebear.com/7.x/bottts/svg?seed=Guest')`;
    }
  }
  // --- CARD AUTH FORM SUBMISSIONS ---
  function handleRegisterSubmit() {
    const username = el.registerUser.value.trim();
    const email = el.registerEmail.value.trim().toLowerCase();
    const password = el.registerPass.value;
    const confirmPass = el.registerConfirmPass.value;
    el.registerError.textContent = "";
    if (!username || !email || !password || !confirmPass) {
      el.registerError.textContent = "All fields are required.";
      return;
    }
    if (password.length < 6) {
      el.registerError.textContent = "Password must be at least 6 characters.";
      return;
    }
    if (password !== confirmPass) {
      el.registerError.textContent = "Passwords do not match.";
      return;
    }
    let users = [];
    try {
      const usersData = localStorage.getItem("glowplay_users");
      if (usersData) users = JSON.parse(usersData);
    } catch (e) {}
    if (users.some(u => u.email === email)) {
      el.registerError.textContent = "Email is already registered.";
      return;
    }
    const newUser = {
      id: "user_" + Date.now(),
      username: username,
      email: email,
      password: password,
      avatar: AVATAR_SEEDS[Math.floor(Math.random() * AVATAR_SEEDS.length)]
    };
    users.push(newUser);
    localStorage.setItem("glowplay_users", JSON.stringify(users));
    el.registerUser.value = "";
    el.registerEmail.value = "";
    el.registerPass.value = "";
    el.registerConfirmPass.value = "";
    toggleAuthTabs("login");
    showToast("Account created! You can now sign in.");
  }
  function handleLoginSubmit() {
    const email = el.loginEmail.value.trim().toLowerCase();
    const password = el.loginPass.value;
    el.loginError.textContent = "";
    if (!email || !password) {
      el.loginError.textContent = "Please enter both credentials.";
      return;
    }
    let users = [];
    try {
      const usersData = localStorage.getItem("glowplay_users");
      if (usersData) users = JSON.parse(usersData);
    } catch (e) {}
    const matchedUser = users.find(u => u.email === email && u.password === password);
    if (!matchedUser) {
      el.loginError.textContent = "Invalid email or password.";
      return;
    }
    localStorage.setItem("glowplay_logged_user", JSON.stringify(matchedUser));
    el.loginEmail.value = "";
    el.loginPass.value = "";
    loginUserSession(matchedUser);
  }
  function handleGuestLogin() {
    const guestUser = {
      id: "guest",
      username: "Guest Listener",
      email: "guest@glowplay.com",
      avatar: "Guest"
    };
    loginUserSession(guestUser);
  }
  function handleLogout() {
    player.stop();
    resetPlayerUI();

    state.currentUser = null;
    localStorage.removeItem("glowplay_logged_user");
    el.mainAppContainer.style.display = "none";
    el.authContainer.style.display = "flex";

    showToast("Signed out successfully");
  }
  function toggleAuthTabs(mode) {
    if (mode === "login") {
      el.tabLoginBtn.classList.add("active");
      el.tabRegisterBtn.classList.remove("active");
      el.formLogin.classList.add("active");
      el.formRegister.classList.remove("active");
    } else {
      el.tabLoginBtn.classList.remove("active");
      el.tabRegisterBtn.classList.add("active");
      el.formLogin.classList.remove("active");
      el.formRegister.classList.add("active");
    }
  }
  // --- RENDER VIEWS & SONG ROWS ---
  function renderSongs() {
    let filtered = [...state.allSongs];
    // Filter by Top Chips: "All" | "Music" | "Video"
    if (state.activeChip === "music") {
      filtered = filtered.filter(s => !s.isVideo);
    } else if (state.activeChip === "video") {
      filtered = filtered.filter(s => s.isVideo);
    }
    // Filter by Search Query
    if (state.searchQuery.trim() !== "") {
      const q = state.searchQuery.toLowerCase();
      filtered = filtered.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.album.toLowerCase().includes(q)
      );
    }
    // Filter by View Context
    if (state.currentView === "favorites") {
      filtered = filtered.filter(s => state.favorites.includes(s.id));
      el.currentViewTitle.textContent = "Favorites";
    } else if (state.currentView === "recent") {
      filtered = state.recentPlays.map(id => state.allSongs.find(s => s.id === id)).filter(Boolean);
      el.currentViewTitle.textContent = "Recently Played";
    } else if (state.currentView.startsWith("playlist-")) {
      const playlistId = state.currentView.replace("playlist-", "");
      const playlist = state.playlists[playlistId];
      if (playlist) {
        filtered = filtered.filter(s => playlist.songIds.includes(s.id));
        el.currentViewTitle.textContent = playlist.name;
      } else {
        state.currentView = "home";
        el.currentViewTitle.textContent = "All Songs";
      }
    } else {
      el.currentViewTitle.textContent = "All Songs";
    }
    // Render Recents cards only on home view
    if (state.currentView === "home" && state.searchQuery.trim() === "") {
      el.homeRecentsSection.style.display = "block";
      renderRecentsCards();
    } else {
      el.homeRecentsSection.style.display = "none";
    }
    el.songsList.innerHTML = "";
    if (filtered.length === 0) {
      el.songsList.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 40px 0;">No songs available in this view.</div>`;
      return;
    }
    const currentTrack = state.queueIndex >= 0 ? state.queue[state.queueIndex] : null;
    filtered.forEach((song, idx) => {
      const isCurrent = currentTrack && currentTrack.id === song.id;
      const isFav = state.favorites.includes(song.id);

      const row = document.createElement("div");
      row.className = `song-row ${isCurrent ? 'playing' : ''}`;
      row.dataset.songId = song.id;

      row.innerHTML = `
        <div class="song-number">${isCurrent && player.isPlaying ? '<i class="fa-solid fa-volume-high text-secondary" style="color: var(--spotify-green)"></i>' : idx + 1}</div>
        <div class="song-title-col">
          <div class="song-thumb" style="background-image: url('${song.cover}')"></div>
          <div class="song-metadata">
            <div class="song-title">${escapeHtml(song.title)}</div>
            <div class="song-artist">${escapeHtml(song.artist)}</div>
          </div>
        </div>
        <div class="song-album-col">${escapeHtml(song.album)}</div>
        <div class="song-genre-col">${escapeHtml(song.genre)}</div>
        <div class="song-duration-col">${song.durationStr}</div>
        <div class="song-actions-col">
          <button class="song-action-btn btn-fav ${isFav ? 'fav-active' : ''}" title="Add to Favorites">
            <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-plus"></i>
          </button>
          <button class="song-action-btn btn-add-playlist" title="Add to Playlist">
            <i class="fa-solid fa-folder-plus"></i>
          </button>
          <button class="song-action-btn btn-download-row" title="Download Song">
            <i class="fa-solid fa-download"></i>
          </button>
        </div>
      `;
      row.addEventListener("click", (e) => {
        if (e.target.closest(".song-action-btn")) return;
        state.queue = [...filtered];
        state.queueIndex = state.queue.findIndex(s => s.id === song.id);
        playCurrentQueueIndex();
      });
      row.querySelector(".btn-fav").onclick = (e) => {
        e.stopPropagation();
        toggleFavorite(song.id);
      };
      row.querySelector(".btn-add-playlist").onclick = (e) => {
        e.stopPropagation();
        openAddSongToPlaylistModal(song.id);
      };
      row.querySelector(".btn-download-row").onclick = (e) => {
        e.stopPropagation();
        downloadSongFile(song);
      };
      el.songsList.appendChild(row);
    });
  }
  // Render cards under Recents section
  function renderRecentsCards() {
    el.recentsCardsList.innerHTML = "";

    const recentIds = state.recentPlays.slice(0, 6);
    const recentSongs = recentIds.map(id => state.allSongs.find(s => s.id === id)).filter(Boolean);

    if (recentSongs.length < 6) {
      state.allSongs.forEach(song => {
        if (recentSongs.length < 6 && !recentSongs.some(s => s.id === song.id)) {
          recentSongs.push(song);
        }
      });
    }
    recentSongs.forEach(song => {
      const card = document.createElement("div");
      card.className = "recent-song-card";

      let subtitleText = "Playlist • Fatima ♡.°";
      if (song.id === "song-atif-aslam-2") subtitleText = "Single • Atif Aslam";
      else if (song.id === "song-arijit-singh-1") subtitleText = "Album • Aashiqui 2";
      else if (song.id === "song-aima-baig-1") subtitleText = "Coke Studio";
      card.innerHTML = `
        <div class="recent-card-img-box" style="background-image: url('${song.cover}')"></div>
        <div class="recent-card-title">${escapeHtml(song.title)}</div>
        <div class="recent-card-desc">${subtitleText}</div>
      `;
      card.addEventListener("click", () => {
        state.queue = [...state.allSongs];
        state.queueIndex = state.queue.findIndex(s => s.id === song.id);
        playCurrentQueueIndex();
      });
      el.recentsCardsList.appendChild(card);
    });
  }
  function renderPlaylistsList() {
    el.playlistsList.innerHTML = "";
    Object.keys(state.playlists).forEach(id => {
      const playlist = state.playlists[id];
      const div = document.createElement("div");
      div.className = `playlist-item ${state.currentView === 'playlist-' + id ? 'active' : ''}`;
      div.dataset.playlistId = id;

      div.innerHTML = `
        <div class="playlist-item-name">
          <i class="fa-solid fa-list-ul"></i>
          <span>${escapeHtml(playlist.name)}</span>
        </div>
        <button class="playlist-delete-btn" title="Delete Playlist">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      div.onclick = (e) => {
        if (e.target.closest(".playlist-delete-btn")) return;
        selectView(`playlist-${id}`);
      };
      div.querySelector(".playlist-delete-btn").onclick = (e) => {
        e.stopPropagation();
        deletePlaylist(id);
      };
      el.playlistsList.appendChild(div);
    });
  }
  function renderQueue() {
    el.queueList.innerHTML = "";
    if (state.queue.length === 0) {
      el.queueList.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 12px; padding: 20px 0;">Queue is empty.</div>`;
      return;
    }
    state.queue.forEach((song, idx) => {
      const isActive = idx === state.queueIndex;
      const div = document.createElement("div");
      div.className = `queue-item ${isActive ? 'active' : ''}`;

      div.innerHTML = `
        <div class="queue-art" style="background-image: url('${song.cover}')"></div>
        <div class="queue-meta">
          <div class="queue-name">${escapeHtml(song.title)}</div>
          <div class="queue-artist">${escapeHtml(song.artist)}</div>
        </div>
        <button class="queue-remove-btn" title="Remove from queue">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;
      div.onclick = (e) => {
        if (e.target.closest(".queue-remove-btn")) return;
        state.queueIndex = idx;
        playCurrentQueueIndex();
      };
      div.querySelector(".queue-remove-btn").onclick = (e) => {
        e.stopPropagation();
        removeFromQueue(idx);
      };
      el.queueList.appendChild(div);
    });
  }
  // --- DYNAMIC MUSIC DOWNLOAD MANAGER ---
  async function downloadSongFile(song) {
    if (!song || !song.url) return;

    const buttons = document.querySelectorAll(`[data-song-id="${song.id}"] .btn-download-row, #player-download-btn`);

    buttons.forEach(btn => {
      btn.innerHTML = `<div class="toast-spinner"></div>`;
      btn.disabled = true;
    });
    showToast(`Downloading: ${song.title}...`, 3000);
    try {
      const response = await fetch(song.url);
      if (!response.ok) throw new Error("CORS or network error");

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `${song.title} - ${song.artist}.mp3`;
      document.body.appendChild(a);
      a.click();

      document.body.removeChild(a);
      window.URL.revokeObjectURL(objectUrl);

      showToast(`Completed: ${song.title}`, 4000);
    } catch (e) {
      console.error("Download failed:", e);
      showToast("Download failed due to network constraints.", 4000, true);
    } finally {
      buttons.forEach(btn => {
        btn.innerHTML = `<i class="fa-solid fa-download"></i>`;
        btn.disabled = false;
      });
    }
  }
  // --- RECENTLY PLAYED HISTORY ---
  function addToRecentlyPlayed(songId) {
    const index = state.recentPlays.indexOf(songId);
    if (index >= 0) {
      state.recentPlays.splice(index, 1);
    }

    state.recentPlays.unshift(songId);

    if (state.recentPlays.length > 8) {
      state.recentPlays.pop();
    }

    saveUserData();
    if (state.currentView === "recent") {
      renderSongs();
    } else if (state.currentView === "home") {
      renderRecentsCards();
    }
  }
  // --- PLAYER CONTROLS HUB ---
  function initPlayerBar() {
    updateVolumeSlider(state.volume);
    player.setVolume(state.volume);
    updateShuffleBtnState();
    updateRepeatBtnState();
  }
  function playCurrentQueueIndex() {
    if (state.queueIndex < 0 || state.queueIndex >= state.queue.length) return;

    const track = state.queue[state.queueIndex];
    player.playTrack(track);

    addToRecentlyPlayed(track.id);
    updatePlayingTrackUI(track);
  }
  function loadTrackMetadataOnly(track) {
    if (!track) return;
    updatePlayingTrackUI(track);
    player.currentTrack = track;

    player.isPlaying = false;
    el.playIcon.className = "fa-solid fa-play";
    el.playerPlayBtn.classList.remove("playing");
    el.nowPlayingArt.classList.remove("playing");
  }
  function updatePlayingTrackUI(track) {
    if (!track) return;

    // Bottom player updates
    el.playerThumb.style.backgroundImage = `url('${track.cover}')`;
    el.playerTitle.textContent = track.title;
    el.playerArtist.textContent = track.artist;

    const isFav = state.favorites.includes(track.id);
    if (isFav) {
      el.playerFavBtn.innerHTML = '<i class="fa-solid fa-plus text-secondary" style="color: var(--spotify-green)"></i>';
      el.nowPlayingFavBtn.innerHTML = '<i class="fa-solid fa-check text-secondary" style="color: var(--spotify-green)"></i>';
    } else {
      el.playerFavBtn.innerHTML = '<i class="fa-regular fa-plus"></i>';
      el.nowPlayingFavBtn.innerHTML = '<i class="fa-regular fa-plus"></i>';
    }
    // Right Sidebar updates
    el.nowPlayingHeaderTitle.textContent = track.title;
    el.nowPlayingArt.style.backgroundImage = `url('${track.cover}')`;
    if (player.isPlaying) {
      el.nowPlayingArt.classList.add("playing");
    }
    el.nowPlayingTitle.textContent = track.title;
    el.nowPlayingArtist.textContent = track.artist;
    // About the Artist updates
    el.artistCardName.textContent = track.artist.split(",")[0];
    el.artistCardBg.style.backgroundImage = `url('${track.bioImage || track.cover}')`;
    el.artistCardBio.textContent = track.bio || "Artist biography details loaded dynamically once selected.";
    el.timeDuration.textContent = formatTime(track.duration);
    updateProgressFill(0);
    renderSongs();
    renderQueue();
  }
  function togglePlay() {
    if (!player.currentTrack && state.allSongs.length > 0) {
      state.queue = [...state.allSongs];
      state.queueIndex = 0;
      playCurrentQueueIndex();
      return;
    }
    if (!player.currentTrack) return;
    if (player.isPlaying) {
      player.pause();
      el.playIcon.className = "fa-solid fa-play";
      el.playerPlayBtn.classList.remove("playing");
      el.nowPlayingArt.classList.remove("playing");
    } else {
      player.resume();
      el.playIcon.className = "fa-solid fa-pause";
      el.playerPlayBtn.classList.add("playing");
      el.nowPlayingArt.classList.add("playing");
    }
  }
  function playNext() {
    if (state.queue.length === 0) return;
    if (state.shuffle) {
      state.queueIndex = Math.floor(Math.random() * state.queue.length);
    } else {
      state.queueIndex = (state.queueIndex + 1) % state.queue.length;
    }
    playCurrentQueueIndex();
  }
  function playPrev() {
    if (state.queue.length === 0) return;
    if (player.elapsedTime > 3) {
      player.seek(0);
      return;
    }
    state.queueIndex--;
    if (state.queueIndex < 0) {
      state.queueIndex = state.queue.length - 1;
    }
    playCurrentQueueIndex();
  }
  function handleTrackEnded() {
    if (state.repeat === "one") {
      player.playTrack(player.currentTrack);
    } else if (state.repeat === "all" || state.queueIndex < state.queue.length - 1 || state.shuffle) {
      playNext();
    } else {
      player.stop();
      el.playIcon.className = "fa-solid fa-play";
      el.playerPlayBtn.classList.remove("playing");
      el.nowPlayingArt.classList.remove("playing");
      updateProgressFill(0);
      el.timeCurrent.textContent = "0:00";
    }
  }
  player.onProgressUpdate = (elapsed) => {
    el.timeCurrent.textContent = formatTime(elapsed);
    if (player.currentTrack) {
      const percentage = (elapsed / player.currentTrack.duration) * 100;
      updateProgressFill(percentage);
    }
  };
  player.onTrackEnded = () => {
    handleTrackEnded();
  };
  function updateProgressFill(percentage) {
    el.progressFill.style.width = `${percentage}%`;
    el.progressHandle.style.left = `${percentage}%`;
  }
  function updateVolumeSlider(volume) {
    const percentage = volume * 100;
    el.volumeFill.style.width = `${percentage}%`;
    el.volumeHandle.style.left = `${percentage}%`;

    if (volume === 0 || state.isMuted) {
      el.volumeIcon.className = "fa-solid fa-volume-xmark";
    } else if (volume < 0.4) {
      el.volumeIcon.className = "fa-solid fa-volume-low";
    } else {
      el.volumeIcon.className = "fa-solid fa-volume-high";
    }
  }
  function getSliderPercentage(e, container) {
    const rect = container.getBoundingClientRect();
    const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
    return Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
  }
  // --- ACTIONS ---
  function toggleFavorite(songId) {
    const idx = state.favorites.indexOf(songId);
    if (idx >= 0) {
      state.favorites.splice(idx, 1);
      showToast("Removed from favorites");
    } else {
      state.favorites.push(songId);
      showToast("Added to favorites");
    }
    saveUserData();
    renderSongs();

    if (player.currentTrack && player.currentTrack.id === songId) {
      updatePlayingTrackUI(player.currentTrack);
    }
  }
  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    updateShuffleBtnState();
  }
  function updateShuffleBtnState() {
    if (state.shuffle) el.playerShuffleBtn.classList.add("active");
    else el.playerShuffleBtn.classList.remove("active");
  }
  function toggleRepeat() {
    if (state.repeat === "off") state.repeat = "all";
    else if (state.repeat === "all") state.repeat = "one";
    else state.repeat = "off";
    updateRepeatBtnState();
  }
  function updateRepeatBtnState() {
    el.playerRepeatBtn.classList.remove("active");
    el.playerRepeatBtn.innerHTML = '<i class="fa-solid fa-repeat"></i>';

    if (state.repeat === "all") {
      el.playerRepeatBtn.classList.add("active");
    } else if (state.repeat === "one") {
      el.playerRepeatBtn.classList.add("active");
      el.playerRepeatBtn.innerHTML = '<i class="fa-solid fa-repeat"></i><span style="position:absolute;font-size:8px;font-weight:800;bottom:0px;right:0px;background:#1db954;color:#000;border-radius:50%;width:11px;height:11px;display:flex;align-items:center;justify-content:center;">1</span>';
    }
  }
  function toggleMute() {
    state.isMuted = !state.isMuted;
    if (state.isMuted) {
      player.setVolume(0);
      updateVolumeSlider(0);
    } else {
      player.setVolume(state.volume);
      updateVolumeSlider(state.volume);
    }
  }
  function removeFromQueue(index) {
    state.queue.splice(index, 1);
    if (index === state.queueIndex) {
      if (state.queue.length === 0) {
        state.queueIndex = -1;
        player.stop();
        resetPlayerUI();
      } else {
        state.queueIndex = state.queueIndex % state.queue.length;
        playCurrentQueueIndex();
      }
    } else if (index < state.queueIndex) {
      state.queueIndex--;
    }
    renderQueue();
  }
  function resetPlayerUI() {
    el.playerThumb.style.backgroundImage = "url('assets/images/default.png')";
    el.playerTitle.textContent = "No song playing";
    el.playerArtist.textContent = "";
    el.timeCurrent.textContent = "0:00";
    el.timeDuration.textContent = "0:00";
    updateProgressFill(0);

    el.playIcon.className = "fa-solid fa-play";
    el.playerPlayBtn.classList.remove("playing");
    el.nowPlayingArt.classList.remove("playing");

    el.nowPlayingHeaderTitle.textContent = "No track";
    el.nowPlayingArt.style.backgroundImage = "url('assets/images/default.png')";
    el.nowPlayingTitle.textContent = "No track playing";
    el.nowPlayingArtist.textContent = "";

    el.artistCardName.textContent = "";
    el.artistCardBg.style.backgroundImage = "url('assets/images/default.png')";
    el.artistCardBio.textContent = "Select a track to view biography.";
  }
  function clearQueue() {
    state.queue = [];
    state.queueIndex = -1;
    player.stop();
    resetPlayerUI();
    renderQueue();
    showToast("Queue cleared");
  }
  function playRadio(artistName) {
    let matchingSongs = state.allSongs.filter(s =>
      s.artist.toLowerCase().includes(artistName.toLowerCase())
    );

    if (matchingSongs.length === 0) {
      matchingSongs = [...state.allSongs];
    }

    state.queue = matchingSongs;
    state.queueIndex = 0;
    playCurrentQueueIndex();
    showToast(`Playing ${artistName} Radio Mix`);
  }
  // --- PLAYLIST CONTROL LOGIC ---
  function openAddSongToPlaylistModal(songId) {
    state.songToAddPlaylist = songId;
    el.modalPlaylistList.innerHTML = "";

    const playlistsKeys = Object.keys(state.playlists);
    if (playlistsKeys.length === 0) {
      el.modalPlaylistList.innerHTML = `<div style="color:var(--text-muted); font-size:13px; text-align:center; padding:10px;">No playlists found. Create one first.</div>`;
    } else {
      playlistsKeys.forEach(id => {
        const p = state.playlists[id];
        const div = document.createElement("div");
        div.className = "modal-list-item";
        div.innerHTML = `
          <span>${escapeHtml(p.name)}</span>
          <span style="font-size:12px; color:var(--text-muted);">${p.songIds.length} tracks</span>
        `;
        div.onclick = () => {
          addSongToPlaylist(state.songToAddPlaylist, id);
          closeModal("modal-playlist-add-song");
        };
        el.modalPlaylistList.appendChild(div);
      });
    }
    openModal("modal-playlist-add-song");
  }
  function addSongToPlaylist(songId, playlistId) {
    const p = state.playlists[playlistId];
    if (p && !p.songIds.includes(songId)) {
      p.songIds.push(songId);
      saveUserData();
      renderPlaylistsList();
      showToast(`Added to playlist: ${p.name}`);
      if (state.currentView === `playlist-${playlistId}`) {
        renderSongs();
      }
    }
  }
  function createNewPlaylist(name) {
    if (!name.trim()) return;
    const id = "playlist_" + Date.now();
    state.playlists[id] = {
      name: name,
      songIds: []
    };
    saveUserData();
    renderPlaylistsList();
    closeModal("modal-playlist-create");
    el.playlistNameInput.value = "";
    selectView(`playlist-${id}`);
    showToast(`Created playlist: ${name}`);
  }
  function deletePlaylist(playlistId) {
    if (confirm("Are you sure you want to delete this playlist?")) {
      delete state.playlists[playlistId];
      saveUserData();
      renderPlaylistsList();
      if (state.currentView === `playlist-${playlistId}`) {
        selectView("home");
      }
      showToast("Playlist deleted");
    }
  }
  function selectView(view) {
    state.currentView = view;
    document.querySelectorAll(".nav-item").forEach(item => {
      if (item.dataset.view === view) item.classList.add("active");
      else item.classList.remove("active");
    });
    document.querySelectorAll(".playlist-item").forEach(item => {
      if (item.dataset.playlistId === view.replace("playlist-", "")) item.classList.add("active");
      else item.classList.remove("active");
    });
    renderSongs();
  }
  // Settings controller
  function openUserSettingsModal() {
    if (!state.currentUser) return;

    el.settingsUsername.value = state.currentUser.username;
    el.settingsPassword.value = "";
    selectedAvatarChoice = state.currentUser.avatar;

    el.statPlaylistsCount.textContent = Object.keys(state.playlists).length;
    el.statFavoritesCount.textContent = state.favorites.length;
    el.statRecentCount.textContent = state.recentPlays.length;
    el.avatarChoicesList.innerHTML = "";
    AVATAR_SEEDS.forEach(seed => {
      const choice = document.createElement("div");
      choice.className = `avatar-choice ${seed === selectedAvatarChoice ? 'active' : ''}`;
      choice.style.backgroundImage = `url('https://api.dicebear.com/7.x/bottts/svg?seed=${seed}')`;

      choice.onclick = () => {
        document.querySelectorAll(".avatar-choice").forEach(c => c.classList.remove("active"));
        choice.classList.add("active");
        selectedAvatarChoice = seed;
      };
      el.avatarChoicesList.appendChild(choice);
    });
    openModal("modal-user-settings");
  }
  function saveUserSettings() {
    const newUsername = el.settingsUsername.value.trim();
    const newPassword = el.settingsPassword.value.trim();
    if (!newUsername) {
      showToast("Username cannot be empty", 3000, true);
      return;
    }
    if (state.currentUser.id === "guest") {
      showToast("Guest settings cannot be saved.", 3000, true);
      closeModal("modal-user-settings");
      return;
    }
    let users = [];
    try {
      const usersData = localStorage.getItem("glowplay_users");
      if (usersData) users = JSON.parse(usersData);
    } catch (e) {}
    const index = users.findIndex(u => u.id === state.currentUser.id);
    if (index >= 0) {
      users[index].username = newUsername;
      users[index].avatar = selectedAvatarChoice;
      if (newPassword !== "") {
        users[index].password = newPassword;
      }

      localStorage.setItem("glowplay_users", JSON.stringify(users));
      localStorage.setItem("glowplay_logged_user", JSON.stringify(users[index]));

      state.currentUser = users[index];
      updateUserProfileUI();
      closeModal("modal-user-settings");
      showToast("Profile settings saved!");
    }
  }
  // Floating notifications
  function showToast(message, duration = 3000, isError = false) {
    const toast = document.createElement("div");
    toast.className = `toast ${isError ? 'toast-error' : ''}`;

    let iconClass = isError ? "fa-solid fa-triangle-exclamation" : "fa-solid fa-circle-check";
    if (message.includes("Downloading:")) {
      toast.innerHTML = `<div class="toast-spinner"></div><span>${escapeHtml(message)}</span>`;
    } else {
      toast.innerHTML = `<i class="${iconClass}"></i><span>${escapeHtml(message)}</span>`;
    }

    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = "slideIn 0.2s reverse forwards";
      setTimeout(() => {
        if (toast.parentNode) el.toastContainer.removeChild(toast);
      }, 200);
    }, duration);
  }
  function openModal(id) {
    document.getElementById(id).classList.add("active");
  }
  function closeModal(id) {
    document.getElementById(id).classList.remove("active");
  }
  // --- EVENT BINDINGS SYSTEM ---
  function setupEventListeners() {
    el.tabLoginBtn.onclick = () => toggleAuthTabs("login");
    el.tabRegisterBtn.onclick = () => toggleAuthTabs("register");
    el.btnSubmitLogin.onclick = handleLoginSubmit;
    el.btnSubmitRegister.onclick = handleRegisterSubmit;
    el.formLogin.onsubmit = (e) => {
      e.preventDefault();
      handleLoginSubmit();
    };
    el.formRegister.onsubmit = (e) => {
      e.preventDefault();
      handleRegisterSubmit();
    };
    el.authGuestLink.onclick = handleGuestLogin;
    el.navHome.onclick = () => selectView("home");
    el.navFavorites.onclick = () => selectView("favorites");
    el.navRecent.onclick = () => selectView("recent");
    el.profileMenuTrigger.onclick = (e) => {
      e.stopPropagation();
      el.profileDropdown.classList.toggle("active");
    };
    window.onclick = () => {
      el.profileDropdown.classList.remove("active");
    };
    el.menuViewProfile.onclick = () => {
      el.profileDropdown.classList.remove("active");
      openUserSettingsModal();
    };
    el.menuLogout.onclick = () => {
      el.profileDropdown.classList.remove("active");
      handleLogout();
    };
    el.btnSaveSettings.onclick = saveUserSettings;
    // Search and chips filtering
    el.globalSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderSongs();
    });
    el.genreFilters.addEventListener("click", (e) => {
      const chip = e.target.closest(".category-chip");
      if (!chip) return;
      document.querySelectorAll(".category-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      state.activeChip = chip.dataset.genre;
      renderSongs();
    });
    // Control bar triggers
    el.playerPlayBtn.onclick = togglePlay;
    el.playerNextBtn.onclick = playNext;
    el.playerPrevBtn.onclick = playPrev;
    el.playerShuffleBtn.onclick = toggleShuffle;
    el.playerRepeatBtn.onclick = toggleRepeat;
    el.btnClearQueue.onclick = clearQueue;
    el.volumeIconBtn.onclick = toggleMute;
    el.playerFavBtn.onclick = () => {
      if (player.currentTrack) toggleFavorite(player.currentTrack.id);
    };
    el.playerDownloadBtn.onclick = () => {
      if (player.currentTrack) downloadSongFile(player.currentTrack);
    };
    // Close panel trigger (Bypasses blank grid column space)
    el.panelCloseSpotify.onclick = () => {
      document.querySelector(".app-container").classList.add("hide-right-panel");
      el.panelRight.style.display = "none";
    };
    // Re-expose right panel
    el.playerThumb.onclick = () => {
      document.querySelector(".app-container").classList.remove("hide-right-panel");
      el.panelRight.style.display = "flex";
    };
    el.playerTitle.onclick = () => {
      document.querySelector(".app-container").classList.remove("hide-right-panel");
      el.panelRight.style.display = "flex";
    };
    el.playerQueueToggle.onclick = () => {
      const isHidden = document.querySelector(".app-container").classList.toggle("hide-right-panel");
      el.panelRight.style.display = isHidden ? "none" : "flex";
    };
    // Now Playing Panel actions
    el.nowPlayingFavBtn.onclick = () => {
      if (player.currentTrack) toggleFavorite(player.currentTrack.id);
    };
    el.nowPlayingShareBtn.onclick = () => {
      if (player.currentTrack) {
        navigator.clipboard.writeText(player.currentTrack.url);
        showToast("Audio link copied to clipboard!");
      }
    };
    // Playlists modals
    el.btnNewPlaylist.onclick = () => {
      openModal("modal-playlist-create");
      el.playlistNameInput.focus();
    };
    el.btnPlaylistCreateSave.onclick = () => {
      createNewPlaylist(el.playlistNameInput.value);
    };
    el.playlistNameInput.onkeydown = (e) => {
      if (e.key === "Enter") createNewPlaylist(el.playlistNameInput.value);
    };
    document.querySelectorAll(".modal-close-btn, .btn-secondary").forEach(btn => {
      btn.onclick = (e) => {
        const modalId = e.target.closest("[data-modal]").dataset.modal;
        closeModal(modalId);
      };
    });
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.onclick = (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      };
    });
    // Seek scrubber
    let isDraggingProgress = false;
    const handleProgressScrub = (e) => {
      if (!player.currentTrack) return;
      const pct = getSliderPercentage(e, el.progressSlider);
      updateProgressFill(pct);
      const seekSeconds = (pct / 100) * player.currentTrack.duration;
      player.seek(seekSeconds);
    };
    el.progressSlider.onmousedown = (e) => {
      isDraggingProgress = true;
      handleProgressScrub(e);
    };
    window.addEventListener("mousemove", (e) => {
      if (isDraggingProgress) handleProgressScrub(e);
    });
    window.addEventListener("mouseup", () => {
      isDraggingProgress = false;
    });
    // Volume scrubber
    let isDraggingVolume = false;
    const handleVolumeScrub = (e) => {
      const pct = getSliderPercentage(e, el.volumeSlider);
      const vol = pct / 100;
      state.volume = vol;
      state.isMuted = false;
      player.setVolume(vol);
      updateVolumeSlider(vol);
    };
    el.volumeSlider.onmousedown = (e) => {
      isDraggingVolume = true;
      handleVolumeScrub(e);
    };
    window.addEventListener("mousemove", (e) => {
      if (isDraggingVolume) handleVolumeScrub(e);
    });
    window.addEventListener("mouseup", () => {
      isDraggingVolume = false;
    });
    // Mobile touch controls
    el.progressSlider.addEventListener("touchstart", (e) => {
      isDraggingProgress = true;
      handleProgressScrub(e);
    }, {passive: true});
    el.volumeSlider.addEventListener("touchstart", (e) => {
      isDraggingVolume = true;
      handleVolumeScrub(e);
    }, {passive: true});
    window.addEventListener("touchmove", (e) => {
      if (isDraggingProgress) handleProgressScrub(e);
      if (isDraggingVolume) handleVolumeScrub(e);
    }, {passive: false});
    window.addEventListener("touchend", () => {
      isDraggingProgress = false;
      isDraggingVolume = false;
    });
    // Popular Radio clicks
    document.querySelectorAll(".radio-card").forEach(card => {
      card.addEventListener("click", () => {
        const artist = card.dataset.artist;
        if (artist) {
          playRadio(artist);
        }
      });
    });
  }
  // --- AUDIO VISUALIZER DRAW LOOP ---
  function startVisualizer() {
    const bufferLength = player.analyser ? player.analyser.frequencyBinCount : 128;
    const dataArray = new Uint8Array(bufferLength);
    function draw() {
      visualizerAnimFrame = requestAnimationFrame(draw);

      const width = el.visualizerCanvas.width;
      const height = el.visualizerCanvas.height;

      canvasCtx.clearRect(0, 0, width, height);
      if (!player.isPlaying) {
        drawIdleWave(width, height);
        return;
      }
      const mode = el.visualizerMode.value;
      const isStream = player.currentTrack && player.currentTrack.url;
      if (mode === "bars") {
        if (isStream) {
          simulateFrequencyData(dataArray, bufferLength);
        } else {
          player.analyser.getByteFrequencyData(dataArray);
        }
        drawFrequencyBars(dataArray, bufferLength, width, height);
      } else if (mode === "wave") {
        if (isStream) {
          simulateTimeDomainData(dataArray, bufferLength);
        } else {
          player.analyser.getByteTimeDomainData(dataArray);
        }
        drawOscilloscopeWave(dataArray, bufferLength, width, height);
      } else if (mode === "circle") {
        if (isStream) {
          simulateFrequencyData(dataArray, bufferLength);
        } else {
          player.analyser.getByteFrequencyData(dataArray);
        }
        drawEnergyCircle(dataArray, bufferLength, width, height);
      }
    }
    draw();
  }
  // --- HIGH FIDELITY SIMULATION ALGORITHMS (CORS BYPASS) ---
  function simulateFrequencyData(dataArray, bufferLength) {
    const time = Date.now() * 0.003;
    for (let i = 0; i < bufferLength; i++) {
      const factor = Math.sin(i * 0.08 - time) * 0.4 + 0.6;
      // Normal FFT falloff slope
      let val = (factor * 210 * Math.pow(1 - i / bufferLength, 1.4));
      // Add flutter shimmer
      val += (Math.random() * 20 - 10);
      dataArray[i] = Math.max(0, Math.min(255, Math.floor(val)));
    }
  }
  function simulateTimeDomainData(dataArray, bufferLength) {
    const time = Date.now() * 0.008;
    for (let i = 0; i < bufferLength; i++) {
      const wave = Math.sin(i * 0.05 + time) * 35 * Math.sin(time * 0.25) +
                   Math.sin(i * 0.12 + time * 1.3) * 12;
      dataArray[i] = Math.max(0, Math.min(255, Math.floor(128 + wave)));
    }
  }
  function drawIdleWave(width, height) {
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    canvasCtx.lineWidth = 1.5;
    const time = Date.now() * 0.003;
    for (let x = 0; x < width; x++) {
      const y = height / 2 + Math.sin(x * 0.04 + time) * 1.2;
      if (x === 0) canvasCtx.moveTo(x, y);
      else canvasCtx.lineTo(x, y);
    }
    canvasCtx.stroke();
  }
  function drawFrequencyBars(dataArray, bufferLength, width, height) {
    const barWidth = (width / (bufferLength / 1.8));
    let barHeight;
    let x = 0;
    canvasCtx.fillStyle = "#ffffff";
    for (let i = 0; i < bufferLength / 1.8; i++) {
      barHeight = (dataArray[i] / 255) * height * 0.95;
      canvasCtx.fillRect(x, height - barHeight, barWidth - 1.5, barHeight);
      x += barWidth;
    }
  }
  // Draw oscilloscope waveform line
  function drawOscilloscopeWave(dataArray, bufferLength, width, height) {
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = "#ffffff";
    canvasCtx.lineWidth = 2;
    const sliceWidth = width / bufferLength;
    let x = 0;
    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = v * height / 2;
      if (i === 0) canvasCtx.moveTo(x, y);
      else canvasCtx.lineTo(x, y);
      x += sliceWidth;
    }
    canvasCtx.lineTo(width, height / 2);
    canvasCtx.stroke();
  }
  // Draw energy circle visualizer
  function drawEnergyCircle(dataArray, bufferLength, width, height) {
    let sum = 0;
    const bassLimit = Math.floor(bufferLength * 0.15);
    for (let i = 0; i < bassLimit; i++) sum += dataArray[i];
    const avgBass = bassLimit > 0 ? sum / bassLimit : 0;
    const bassRatio = avgBass / 255;
    const centerX = width / 2;
    const centerY = height / 2;
    const baseRadius = 24 + bassRatio * 12;
    canvasCtx.beginPath();
    canvasCtx.fillStyle = "rgba(255,255,255,0.05)";
    canvasCtx.arc(centerX, centerY, baseRadius, 0, 2 * Math.PI);
    canvasCtx.fill();
    const totalDots = 28;
    for (let i = 0; i < totalDots; i++) {
      const freqIdx = Math.floor((i / totalDots) * (bufferLength / 2));
      const val = dataArray[freqIdx] / 255;
      const angle = (i / totalDots) * Math.PI * 2;
      const dotRadius = baseRadius + 4 + val * 20;
      const dotX = centerX + Math.cos(angle) * dotRadius;
      const dotY = centerY + Math.sin(angle) * dotRadius;
      canvasCtx.beginPath();
      canvasCtx.fillStyle = "#ffffff";
      canvasCtx.arc(dotX, dotY, 1.5 + val * 2, 0, 2 * Math.PI);
      canvasCtx.fill();
    }
  }
  function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
});
