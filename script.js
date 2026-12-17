// ===================================
// SUPABASE CONNECTION
// ===================================

const SUPABASE_URL = "https://ectcxamowxrerzcdffds.supabase.co";
const SUPABASE_KEY = "sb_publishable_yxI6rTKFsERhVa4TNgrw8A_gijhDZrf";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ===================================
// APP SETTINGS
// ===================================

let songs = [];
let loops = [];

let selectedCategory = "all";
let selectedLoopCategory = "all";

let myList = JSON.parse(
    localStorage.getItem("myMusicList") || "[]"
);

let currentLoop = null;

const songList = document.getElementById("songList");
const mySongList = document.getElementById("mySongList");
const loopList = document.getElementById("loopList");
const searchInput = document.getElementById("searchInput");

const audio = document.getElementById("audioElement");
// PLAYBACK SPEED CONTROL

document.getElementById("speedControl").addEventListener("change", function() {
    audio.playbackRate = Number(this.value);
});

// ===================================
// NAVIGATION
// ===================================

document.querySelectorAll(".nav-item").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        button.classList.add("active");

        document.getElementById(
            button.dataset.page
        ).classList.add("active");

        if (button.dataset.page === "myListPage") {
            renderMyList();
        }

    });

});


// ===================================
// THEME
// ===================================

const themeToggle = document.getElementById("themeToggle");

if (localStorage.getItem("musicTheme") === "light") {
    document.body.classList.add("light");
    themeToggle.textContent = "☀";
}

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("light");

    const light = document.body.classList.contains("light");

    localStorage.setItem(
        "musicTheme",
        light ? "light" : "dark"
    );

    themeToggle.textContent = light ? "☀" : "☾";

});


// ===================================
// LOAD SONGS FROM SUPABASE
// ===================================

async function loadSongs() {

    songList.innerHTML = '<div class="loading">Loading songs...</div>';

    const { data, error } = await db
        .from("songs")
        .select(`
            id,
            title,
            song_categories (
                categories (
                    name,
                    slug
                )
            )
        `)
        .eq("is_published", true)
        .order("title");

    if (error) {
        console.error(error);
        songList.innerHTML =
            '<div class="empty">Could not load songs. Check your connection.</div>';
        return;
    }

    songs = data.map(song => ({

        id: song.id,
        title: song.title,

        categories: song.song_categories
            .map(item => item.categories)
            .filter(Boolean)

    }));

    renderSongs();

}


// ===================================
// DISPLAY SONGS
// ===================================

function renderSongs() {

    const search = searchInput.value.toLowerCase().trim();

    let filtered = songs.filter(song => {

        const matchesSearch = song.title.toLowerCase().includes(search);

        const matchesCategory =
            selectedCategory === "all" ||
            song.categories.some(category =>
                category.slug === selectedCategory
            );

        return matchesSearch && matchesCategory;

    });

    document.getElementById("songCount").textContent =
        `${filtered.length} songs`;

    songList.innerHTML = "";

    if (filtered.length === 0) {
        songList.innerHTML =
            '<div class="empty">No songs found.</div>';
        return;
    }

    filtered.forEach(song => {

        const added = myList.includes(song.id);

        const categories = song.categories
            .map(category => category.name)
            .join(" · ");

        const item = document.createElement("div");
        item.className = "song-item";

        const details = document.createElement("div");
        details.className = "song-details";

        const title = document.createElement("h3");
        title.textContent = song.title;

        const category = document.createElement("p");
        category.textContent = categories;

        details.append(title, category);

        const button = document.createElement("button");
        button.className = "add-btn";
        button.textContent = added ? "−" : "+";

        button.addEventListener("click", () => {
            toggleSong(song.id);
        });

        item.append(details, button);
        songList.appendChild(item);

    });

}


// ===================================
// CATEGORY FILTER
// ===================================

document.querySelectorAll("#categories .category").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll("#categories .category")
            .forEach(item => item.classList.remove("active"));

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        const headings = {
            all: "All Songs",
            worship: "Worship",
            makossa: "Makossa",
            ariaria: "Ariaria"
        };

        document.getElementById("songHeading").textContent =
            headings[selectedCategory];

        renderSongs();

    });

});

searchInput.addEventListener("input", renderSongs);


// ===================================
// ADD / REMOVE SONGS
// ===================================

function toggleSong(id) {

    if (myList.includes(id)) {

        myList = myList.filter(songId => songId !== id);

    } else {

        myList.push(id);

    }

    saveMyList();
    renderSongs();

    if (document.getElementById("myListPage").classList.contains("active")) {
        renderMyList();
    }

}


function saveMyList() {

    localStorage.setItem(
        "myMusicList",
        JSON.stringify(myList)
    );

}


// ===================================
// DISPLAY MY LIST
// ===================================

let activeMyListCategory = "Worship";
function renderMyList() {

    mySongList.innerHTML = "";

    const selectedSongs = myList
        .map(id => songs.find(song => song.id === id))
        .filter(Boolean);

    if (selectedSongs.length === 0) {

        mySongList.innerHTML =
            '<div class="empty">Your list is empty. Add songs from Home.</div>';

        return;

    }

    const categorySongs = selectedSongs.filter(song =>
    song.categories.some(category =>
        category.name.toLowerCase() === activeMyListCategory.toLowerCase()
    )
);

categorySongs.forEach((song, index) => {

        const item = document.createElement("div");
        item.className = "song-item";

        const details = document.createElement("div");
        details.className = "song-details";

        const title = document.createElement("h3");
        title.textContent = song.title;

        const category = document.createElement("p");
        category.textContent = song.categories
            .map(item => item.name)
            .join(" · ");

        details.append(title, category);

        const button = document.createElement("button");
        button.className = "add-btn";
        button.textContent = "−";

        button.addEventListener("click", () => {
            toggleSong(song.id);
        });

        item.append(details, button);

        item.draggable = true;

        item.addEventListener("dragstart", event => {
            event.dataTransfer.setData("text/plain", index);
        });

        item.addEventListener("dragover", event => {
            event.preventDefault();
        });

        item.addEventListener("drop", event => {

            event.preventDefault();

            const oldIndex = Number(
                event.dataTransfer.getData("text/plain")
            );

            const newIndex = index;

            const moved = myList.splice(oldIndex, 1)[0];

            myList.splice(newIndex, 0, moved);

            saveMyList();
            renderMyList();

        });

        mySongList.appendChild(item);

    });

}
// ===================================
// SHARE MY LIST
// ===================================

async function shareMyList() {

    const selectedSongs = myList
        .map(id => songs.find(song => song.id === id))
        .filter(song => song && song.categories.some(category =>
            category.name.toLowerCase() === activeMyListCategory.toLowerCase()
        ));

    if (selectedSongs.length === 0) {
        alert("No songs in this category!");
        return;
    }

    let message = `MY ${activeMyListCategory.toUpperCase()} SONGS 🎵\n\n`;

    selectedSongs.forEach((song, index) => {
        message += `${index + 1}. ${song.title}\n`;
    });

    if (navigator.share) {
        try {
            await navigator.share({
                title: "My Music List",
                text: message
            });
        } catch (error) {
            console.log("Sharing cancelled or unavailable.");
        }
    } else {
        await navigator.clipboard.writeText(message);
        alert("List copied! You can now paste it anywhere.");
    }
}

// SHARE BUTTON
document.getElementById("shareBtn").addEventListener(
    "click",
    shareMyList
);

// ===================================
// SHUFFLE AND CLEAR
// ===================================

document.getElementById("shuffleBtn").addEventListener("click", () => {

    for (let i = myList.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [myList[i], myList[j]] = [myList[j], myList[i]];

    }

    saveMyList();
    renderMyList();

});


document.getElementById("clearBtn").addEventListener("click", () => {

    if (!myList.length) return;

    if (confirm("Are you sure you want to clear your entire list?")) {

        myList = [];

        saveMyList();
        renderMyList();
        renderSongs();

    }

});


// ===================================
// LOAD AUDIO LOOPS
// ===================================

async function loadLoops() {

    loopList.innerHTML = '<div class="loading">Loading loops...</div>';

    const { data, error } = await db
        .from("loops")
        .select("*")
        .eq("is_published", true)
        .order("title");

    if (error) {
        console.error(error);
        loopList.innerHTML =
            '<div class="empty">Could not load loops.</div>';
        return;
    }

    loops = data;
    renderLoops();

}


// ===================================
// DISPLAY LOOPS
// ===================================

function renderLoops() {

    const filtered = loops.filter(loop =>
        selectedLoopCategory === "all" ||
        loop.category === selectedLoopCategory
    );

    loopList.innerHTML = "";

    if (!filtered.length) {

        loopList.innerHTML =
            '<div class="empty">No loops available yet.</div>';

        return;

    }

    filtered.forEach(loop => {

        const item = document.createElement("div");
        item.className = "song-item";

        const details = document.createElement("div");
        details.className = "song-details";

        const title = document.createElement("h3");
        title.textContent = loop.title;

        const category = document.createElement("p");
        category.textContent = loop.category.replace("_", " ");

        details.append(title, category);

        const button = document.createElement("button");
        button.className = "add-btn";
        button.textContent = "▶";

        button.addEventListener("click", () => {
            playLoop(loop);
        });

        item.append(details, button);

        loopList.appendChild(item);

    });

}


// ===================================
// LOOP CATEGORY FILTER
// ===================================

document.querySelectorAll(".loop-categories .category")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".loop-categories .category")
                .forEach(item => item.classList.remove("active"));

            button.classList.add("active");

            selectedLoopCategory = button.dataset.loop;

            renderLoops();

        });

    });


// ===================================
// AUDIO PLAYER
// ===================================

function playLoop(loop) {

    const { data } = db.storage
        .from("music-loops")
        .getPublicUrl(loop.audio_path);

    audio.src = data.publicUrl;

    currentLoop = loop;

    document.getElementById("nowPlaying").textContent = loop.title;

    document.getElementById("playerStatus").textContent = "Playing";

    audio.play();

}


document.getElementById("playPauseBtn").addEventListener("click", () => {

    if (!currentLoop) return;

    if (audio.paused) {
        audio.play();
    } else {
        audio.pause();
    }

});


document.getElementById("stopBtn").addEventListener("click", () => {

    audio.pause();
    audio.currentTime = 0;

    document.getElementById("playerStatus").textContent = "Stopped";

});


audio.addEventListener("play", () => {

    document.getElementById("playPauseBtn").textContent = "Ⅱ";
    document.getElementById("playerStatus").textContent = "Playing";

});


audio.addEventListener("pause", () => {

    document.getElementById("playPauseBtn").textContent = "▶";

    if (currentLoop) {
        document.getElementById("playerStatus").textContent = "Paused";
    }

});


audio.addEventListener("timeupdate", () => {

    if (!audio.duration) return;

    document.getElementById("progressBar").value =
        (audio.currentTime / audio.duration) * 100;

    document.getElementById("currentTime").textContent =
        formatTime(audio.currentTime);

});


audio.addEventListener("loadedmetadata", () => {

    document.getElementById("duration").textContent =
        formatTime(audio.duration);

});


document.getElementById("progressBar").addEventListener("input", event => {

    if (audio.duration) {

        audio.currentTime =
            (event.target.value / 100) * audio.duration;

    }

});


document.getElementById("volumeControl").addEventListener("input", event => {

    audio.volume = event.target.value;

});


function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return `${minutes}:${String(remaining).padStart(2, "0")}`;

}


// ===================================
// CONTACT ADMIN
// ===================================

// Replace with your WhatsApp number.
// Use international format without + or spaces.

const ADMIN_WHATSAPP = "2348134436874";

document.getElementById("contactBtn").addEventListener("click", () => {

    const message = encodeURIComponent(
        "Hello Admin, I have a suggestion/complaint regarding My Music List."
    );

    window.open(
        `https://wa.me/${ADMIN_WHATSAPP}?text=${message}`,
        "_blank"
    );

});
// ===================================
// ADMIN LOGIN & ACCESS CONTROL
// ===================================

const adminLogin = document.getElementById("adminLogin");
const adminDashboard = document.getElementById("adminDashboard");


// Open admin page using #admin in the website URL
function openAdminPage() {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById("adminPage").classList.add("active");

}

if (window.location.hash === "#admin") {
    openAdminPage();
}


// Verify whether a user is an authorised admin
async function verifyAdmin(user) {
console.log("verifyAdmin function started");

    const { data, error } = await db
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error || !data) {
        await db.auth.signOut();

        adminLogin.style.display = "block";
        adminDashboard.style.display = "none";

        document.getElementById("loginMessage").textContent =
            "You are not authorised to access this dashboard.";

        return false;
    }

    adminLogin.style.display = "none";
adminDashboard.style.display = "block";

loadAdminSongs();
loadAdminLoops();

return true;

}


// ADMIN SIGN IN
document.getElementById("adminLoginForm")
.addEventListener("submit", async event => {

    event.preventDefault();

    const email = document.getElementById("adminEmail").value;
    const password = document.getElementById("adminPassword").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Signing in...";

    const { data, error } = await db.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = "Login failed. Check your email and password.";
        return;
    }

    const authorised = await verifyAdmin(data.user);

    if (authorised) {
        message.textContent = "";
        alert("Welcome to your admin dashboard!");
    }

});


// ADMIN LOGOUT
document.getElementById("adminLogout")
.addEventListener("click", async () => {

    await db.auth.signOut();

    adminDashboard.style.display = "none";
    adminLogin.style.display = "block";

    document.getElementById("adminLoginForm").reset();

    document.getElementById("loginMessage").textContent =
        "You have logged out.";

});


// CHECK EXISTING LOGIN SESSION
async function checkAdminSession() {

    const { data } = await db.auth.getSession();

    if (data.session && window.location.hash === "#admin") {
        await verifyAdmin(data.session.user);
    }

}

checkAdminSession();

// ===================================
// ADD SONG TO DATABASE
// ===================================

document.getElementById("addSongForm")
.addEventListener("submit", async event => {

    event.preventDefault();

    const message = document.getElementById("songMessage");
    const title = document.getElementById("songTitle").value.trim();

    const selectedCategories = Array.from(
        document.querySelectorAll('input[name="songCategory"]:checked')
    ).map(input => input.value);

    if (!selectedCategories.length) {
        message.textContent = "Select at least one category.";
        return;
    }

    message.textContent = "Saving song...";

    // Find selected category IDs
    const { data: categories, error: categoryError } = await db
        .from("categories")
        .select("id, slug")
        .in("slug", selectedCategories);

    if (categoryError || !categories || categories.length !== selectedCategories.length) {
        message.textContent = "Could not find the selected categories.";
        return;
    }

    // Save song
    const { data: song, error: songError } = await db
        .from("songs")
        .insert({
            title: title,
            is_published: true
        })
        .select("id")
        .single();

    if (songError) {
        console.error(songError);
        message.textContent = "Could not save song.";
        return;
    }

    // Connect song to its categories
    const categoryLinks = categories.map(category => ({
        song_id: song.id,
        category_id: category.id
    }));

    const { error: linkError } = await db
        .from("song_categories")
        .insert(categoryLinks);

    if (linkError) {
        console.error(linkError);

        // Remove incomplete song
        await db.from("songs").delete().eq("id", song.id);

        message.textContent = "Could not assign categories. Please try again.";
        return;
    }

    message.textContent = "Song added successfully!";

    document.getElementById("addSongForm").reset();

    await loadSongs();

});
// ===================================
// ADMIN SONG MANAGEMENT
// ===================================

async function loadAdminSongs() {

    const container = document.getElementById("adminSongList");

    container.textContent = "Loading songs...";
    console.log("Admin songs loading started");

    const { data, error } = await db
        .from("songs")
        .select("id, title, is_published")
        .order("title");
       console.log("Admin songs query finished:", data, error);

    if (error) {
        console.error(error);
        container.textContent = "Could not load songs.";
        return;
    }

    container.innerHTML = "";

    if (!data.length) {
        container.textContent = "No songs added yet.";
        return;
    }

    data.forEach(song => {

        const item = document.createElement("div");
        item.className = "song-item";

        const details = document.createElement("div");
        details.className = "song-details";

        const title = document.createElement("h3");
        title.textContent = song.title;

        const status = document.createElement("p");
        status.textContent = song.is_published ? "Published" : "Unpublished";

        details.append(title, status);

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

        editButton.addEventListener("click", async () => {

            const newTitle = prompt("Edit song title:", song.title);

            if (!newTitle || !newTitle.trim()) return;

            const { error } = await db
                .from("songs")
                .update({ title: newTitle.trim() })
                .eq("id", song.id);

            if (error) {
                alert("Could not update song.");
                console.error(error);
                return;
            }

            await loadAdminSongs();
            await loadSongs();

        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            if (!confirm(`Delete "${song.title}" permanently?`)) return;

            const { error: linkError } = await db
                .from("song_categories")
                .delete()
                .eq("song_id", song.id);

            if (linkError) {
                alert("Could not remove song categories.");
                console.error(linkError);
                return;
            }

            const { error } = await db
                .from("songs")
                .delete()
                .eq("id", song.id);

            if (error) {
                alert("Could not delete song.");
                console.error(error);
                return;
            }

            await loadAdminSongs();
            await loadSongs();

        });

        item.append(details, editButton, deleteButton);

        container.appendChild(item);

    });

}
// ===================================
// UPLOAD PRACTICE LOOPS
// ===================================

document.getElementById("uploadLoopForm")
.addEventListener("submit", async event => {

    event.preventDefault();

    const message = document.getElementById("loopMessage");
    const title = document.getElementById("loopTitle").value.trim();
    const category = document.getElementById("loopCategory").value;
    const file = document.getElementById("loopFile").files[0];

    if (!file) {
        message.textContent = "Please select an audio file.";
        return;
    }

    message.textContent = "Uploading audio...";

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${Date.now()}_${safeName}`;

    // Upload audio to Supabase Storage
    const { error: uploadError } = await db.storage
        .from("music-loops")
        .upload(filePath, file, {
            contentType: file.type
        });

    if (uploadError) {
        console.error(uploadError);
        message.textContent = "Audio upload failed.";
        return;
    }

    // Save loop details in database
    const { error: databaseError } = await db
        .from("loops")
        .insert({
            title: title,
            category: category,
            audio_path: filePath,
            is_published: true
        });

    if (databaseError) {
        console.error(databaseError);

        await db.storage
            .from("music-loops")
            .remove([filePath]);

        message.textContent = "Could not save loop details.";
        return;
    }

    message.textContent = "Loop uploaded successfully!";

    document.getElementById("uploadLoopForm").reset();

    await loadLoops();
    await loadAdminLoops();

});
// ===================================
// ADMIN LOOP MANAGEMENT
// ===================================

async function loadAdminLoops() {

    const container = document.getElementById("adminLoopList");

    container.textContent = "Loading loops...";

    const { data, error } = await db
        .from("loops")
        .select("*")
        .order("title");

    if (error) {
        console.error(error);
        container.textContent = "Could not load loops.";
        return;
    }

    container.innerHTML = "";

    if (!data.length) {
        container.textContent = "No loops uploaded yet.";
        return;
    }

    data.forEach(loop => {

        const item = document.createElement("div");
        item.className = "song-item";

        const details = document.createElement("div");
        details.className = "song-details";

        const title = document.createElement("h3");
        title.textContent = loop.title;

        const category = document.createElement("p");
        category.textContent = loop.category.replace("_", " ");

        details.append(title, category);
        // REPLACE LOOP AUDIO
const replaceButton = document.createElement("button");
replaceButton.textContent = "Replace Audio";

replaceButton.addEventListener("click", () => {

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "audio/*";

    fileInput.addEventListener("change", async () => {

        const file = fileInput.files[0];

        if (!file) return;

        if (!confirm(`Replace the audio for "${loop.title}"?`)) return;

        const newPath = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

        alert("Uploading replacement audio...");

        const { error: uploadError } = await db.storage
            .from("music-loops")
            .upload(newPath, file, {
                contentType: file.type
            });

        if (uploadError) {
            console.error(uploadError);
            alert("Upload failed.");
            return;
        }

        const { error: updateError } = await db
            .from("loops")
            .update({ audio_path: newPath })
            .eq("id", loop.id);

        if (updateError) {
            console.error(updateError);

            await db.storage.from("music-loops").remove([newPath]);

            alert("Could not update loop.");
            return;
        }

        await db.storage
            .from("music-loops")
            .remove([loop.audio_path]);

        alert("Loop audio replaced successfully!");

        await loadAdminLoops();
        await loadLoops();

    });

    fileInput.click();

});

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            if (!confirm(`Delete "${loop.title}" permanently?`)) return;

            const { error: databaseError } = await db
                .from("loops")
                .delete()
                .eq("id", loop.id);

            if (databaseError) {
                console.error(databaseError);
                alert("Could not delete loop.");
                return;
            }

            const { error: storageError } = await db.storage
                .from("music-loops")
                .remove([loop.audio_path]);

            if (storageError) {
                console.error(storageError);
                alert("Loop record deleted, but its audio file could not be removed.");
            }

            await loadAdminLoops();
            await loadLoops();

        });

        item.append(details, replaceButton, deleteButton);
        container.appendChild(item);

    });

}
// MY LIST CATEGORY FILTER

document.querySelectorAll("#myListCategories button").forEach(button => {

    button.addEventListener("click", () => {

        activeMyListCategory = button.dataset.category;

        document.querySelectorAll("#myListCategories button")
            .forEach(btn => btn.classList.remove("active"));

        button.classList.add("active");

        renderMyList();

    });

});

// ===================================
// START APPLICATION
// ===================================

loadSongs();
loadLoops();
