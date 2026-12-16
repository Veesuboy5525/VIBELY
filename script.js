// =====================================
// VIBELY APPLICATION
// FRONTEND DEMO
// =====================================


// =====================================
// SELECT HTML ELEMENTS
// =====================================

const $ = (id) => document.getElementById(id);

let currentUser = null;
let activeChat = null;


// =====================================
// LOCAL STORAGE DATA
// =====================================

function getUsers() {
    return JSON.parse(localStorage.getItem("vibely_users")) || [];
}

function saveUsers(users) {
    localStorage.setItem("vibely_users", JSON.stringify(users));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem("vibely_current_user"));
}

function saveCurrentUser(user) {
    localStorage.setItem("vibely_current_user", JSON.stringify(user));
}


// =====================================
// TOAST MESSAGE
// =====================================

function showToast(message) {

    const toast = $("toast");

    toast.textContent = message;
    toast.style.display = "block";

    setTimeout(() => {
        toast.style.display = "none";
    }, 2500);

}


// =====================================
// LOGIN AND REGISTER
// =====================================

function showRegister() {

    $("loginForm").style.display = "none";
    $("registerForm").style.display = "block";

}

function showLogin() {

    $("registerForm").style.display = "none";
    $("loginForm").style.display = "block";

}


// =====================================
// REGISTER ACCOUNT
// =====================================

$("registerForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const name = $("registerName").value.trim();
    const username = $("registerUsername").value.trim().replace(/^@/, "");
    const email = $("registerEmail").value.trim().toLowerCase();
    const password = $("registerPassword").value;

    let users = getUsers();

    const exists = users.some(user =>
        user.email === email ||
        user.username.toLowerCase() === username.toLowerCase()
    );

    if (exists) {
        showToast("Email or username already exists!");
        return;
    }

    const newUser = {

        id: "VB" + Date.now(),

        name,
        username,
        email,
        password,

        bio: "",
        image: "",

        friends: [],
        requests: [],
        sentRequests: [],
        blocked: [],

        online: true

    };

    users.push(newUser);

    saveUsers(users);

    showToast("Account created successfully!");

    $("registerForm").reset();

    showLogin();

});


// =====================================
// LOGIN ACCOUNT
// =====================================

$("loginForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;

    const users = getUsers();

    const user = users.find(u =>
        u.email === email &&
        u.password === password
    );

    if (!user) {
        showToast("Invalid email or password!");
        return;
    }

    currentUser = user;

    currentUser.online = true;

    saveCurrentUser(currentUser);

    updateUserInStorage();

    openApplication();

});


// =====================================
// OPEN APPLICATION
// =====================================

function openApplication() {

    $("authScreen").style.display = "none";
    $("appScreen").style.display = "block";

    updateProfile();
    showPage("chats");
    updateAdmin();

}


// =====================================
// UPDATE PROFILE SIDEBAR
// =====================================

function updateProfile() {

    if (!currentUser) return;

    $("myName").textContent = currentUser.name;

    $("myUsername").textContent = "@" + currentUser.username;

    $("myAvatar").textContent =
        currentUser.image ? "" : currentUser.name.charAt(0).toUpperCase();

    if (currentUser.image) {
        $("myAvatar").innerHTML =
            `<img src="${escapeHTML(currentUser.image)}" alt="Profile">`;
    }

    $("profileAvatar").innerHTML = currentUser.image
        ? `<img src="${escapeHTML(currentUser.image)}" alt="Profile">`
        : currentUser.name.charAt(0).toUpperCase();

    $("profileName").value = currentUser.name;
    $("profileUsername").value = currentUser.username;
    $("profileBio").value = currentUser.bio || "";

}


// =====================================
// SAFE HTML TEXT
// =====================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


// =====================================
// UPDATE USER IN STORAGE
// =====================================

function updateUserInStorage() {

    let users = getUsers();

    const index = users.findIndex(u => u.id === currentUser.id);

    if (index !== -1) {
        users[index] = currentUser;
        saveUsers(users);
    }

    saveCurrentUser(currentUser);

}


// =====================================
// NAVIGATION
// =====================================

function showPage(pageName) {

    const pages = [
        "chats",
        "friends",
        "requests",
        "profile",
        "settings",
        "admin"
    ];

    pages.forEach(page => {

        $(page + "Page").style.display =
            page === pageName ? "block" : "none";

    });

    document.querySelectorAll(".navigation button").forEach(btn => {
        btn.classList.remove("active");
    });

    const activeButton = [...document.querySelectorAll(".navigation button")]
        .find(btn => btn.getAttribute("onclick") === `showPage('${pageName}')`);

    if (activeButton) {
        activeButton.classList.add("active");
    }

    if (pageName === "friends") showFriends();
    if (pageName === "requests") showRequests();
    if (pageName === "profile") updateProfile();
    if (pageName === "admin") updateAdmin();
    if (pageName === "chats") showChats();
    if (pageName === "settings") showBlockedUsers();

}


// =====================================
// FRIEND SEARCH
// =====================================

function searchFriends() {

    const value = $("friendSearch").value.trim().toLowerCase();

    const users = getUsers();

    const results = users.filter(user =>

        user.id !== currentUser.id &&

        !currentUser.friends.includes(user.id) &&

        !currentUser.blocked.includes(user.id) &&

        !(user.blocked || []).includes(currentUser.id) &&

        (
            user.username.toLowerCase().includes(value) ||
            user.id.toLowerCase() === value
        )

    );

    const container = $("friendSearchResults");

    container.innerHTML = "";

    if (!value) {
        container.textContent = "Enter username or user ID.";
        return;
    }

    if (results.length === 0) {
        container.textContent = "No users found.";
        return;
    }

    results.forEach(user => {

        const card = document.createElement("div");

        card.className = "friend-card";

        const info = document.createElement("div");

        info.textContent = `${user.name} (@${user.username}) - ${user.id}`;

        const button = document.createElement("button");

        button.textContent = "Add Friend";

        button.addEventListener("click", () => sendRequest(user.id));

        card.append(info, button);

        container.appendChild(card);

    });

}


// =====================================
// SEND FRIEND REQUEST
// =====================================

function sendRequest(receiverId) {

    let users = getUsers();

    let receiver = users.find(u => u.id === receiverId);

    if (!receiver) return;

    if (receiver.requests.includes(currentUser.id)) {
        showToast("Request already sent!");
        return;
    }

    receiver.requests.push(currentUser.id);

    currentUser.sentRequests.push(receiverId);

    saveUsers(users);

    updateUserInStorage();

    showToast("Friend request sent!");

}


// =====================================
// SHOW FRIENDS
// =====================================

function showFriends() {

    const container = $("friendsList");

    container.innerHTML = "";

    currentUser.friends.forEach(friendId => {

        const friend = getUsers().find(u => u.id === friendId);

        if (!friend) return;

        const card = document.createElement("div");

        card.className = "friend-card";

        const info = document.createElement("div");

        info.textContent = `${friend.name} (@${friend.username})`;

        const button = document.createElement("button");

        button.textContent = "Message";

        button.addEventListener("click", () => openChat(friend.id));

        card.append(info, button);

        container.appendChild(card);

    });

    if (!currentUser.friends.length) {
        container.textContent = "No friends added yet.";
    }

}


// =====================================
// SHOW REQUESTS
// =====================================

function showRequests() {

    const received = $("receivedRequests");
    const sent = $("sentRequests");

    received.innerHTML = "";
    sent.innerHTML = "";

    let users = getUsers();

    currentUser.requests.forEach(senderId => {

        const sender = users.find(u => u.id === senderId);

        if (!sender) return;

        const card = document.createElement("div");

        card.className = "friend-card";

        const info = document.createElement("div");

        info.textContent = sender.name;

        const accept = document.createElement("button");

        accept.textContent = "Accept";

        accept.onclick = () => acceptRequest(senderId);

        const reject = document.createElement("button");

        reject.textContent = "Reject";

        reject.onclick = () => rejectRequest(senderId);

        card.append(info, accept, reject);

        received.appendChild(card);

    });

    if (!currentUser.requests.length) {
        received.textContent = "No new requests.";
    }

    currentUser.sentRequests.forEach(id => {

        const user = users.find(u => u.id === id);

        if (!user) return;

        const p = document.createElement("p");

        p.textContent = "Request sent to: " + user.username;

        sent.appendChild(p);

    });

    if (!currentUser.sentRequests.length) {
        sent.textContent = "No sent requests.";
    }

}


// =====================================
// ACCEPT REQUEST
// =====================================

function acceptRequest(senderId) {

    let users = getUsers();

    let sender = users.find(u => u.id === senderId);

    if (!sender) return;

    currentUser.requests =
        currentUser.requests.filter(id => id !== senderId);

    currentUser.friends.push(senderId);

    sender.friends.push(currentUser.id);

    sender.sentRequests =
        sender.sentRequests.filter(id => id !== currentUser.id);

    saveUsers(users);

    updateUserInStorage();

    showRequests();

    showToast("Friend request accepted!");

}


// =====================================
// REJECT REQUEST
// =====================================

function rejectRequest(senderId) {

    let users = getUsers();

    let sender = users.find(u => u.id === senderId);

    currentUser.requests =
        currentUser.requests.filter(id => id !== senderId);

    if (sender) {
        sender.sentRequests =
            sender.sentRequests.filter(id => id !== currentUser.id);
    }

    saveUsers(users);

    updateUserInStorage();

    showRequests();

    showToast("Request rejected!");

}


// =====================================
// CHAT SYSTEM
// =====================================

function getMessages() {

    return JSON.parse(localStorage.getItem("vibely_messages")) || {};

}

function openChat(friendId) {

    if (!currentUser.friends.includes(friendId)) {
        showToast("You must be friends first!");
        return;
    }

    activeChat = friendId;

    let friend = getUsers().find(u => u.id === friendId);

    $("chatUserName").textContent = friend.name;

    $("chatUserStatus").textContent =
        friend.online ? "Online" : "Offline";

    showPage("chats");

    showMessages();

}


// =====================================
// SHOW CHATS
// =====================================

function showChats() {

    const container = $("chatListContainer");

    container.innerHTML = "";

    currentUser.friends.forEach(id => {

        const friend = getUsers().find(u => u.id === id);

        if (!friend) return;

        const card = document.createElement("div");

        card.className = "friend-card";

        const name = document.createElement("div");

        name.textContent = friend.name;

        const button = document.createElement("button");

        button.textContent = "Open";

        button.onclick = () => openChat(friend.id);

        card.append(name, button);

        container.appendChild(card);

    });

    if (!currentUser.friends.length) {
        container.textContent = "Add friends to start chatting.";
    }

}


// =====================================
// SEND MESSAGE
// =====================================

$("messageForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const message = $("messageInput").value.trim();

    if (!message) return;

    if (!activeChat) {
        showToast("Select a friend first!");
        return;
    }

    if (!currentUser.friends.includes(activeChat)) {
        showToast("You are not friends with this user.");
        return;
    }

    let messages = getMessages();

    const chatId = [currentUser.id, activeChat].sort().join("_");

    if (!messages[chatId]) {
        messages[chatId] = [];
    }

    messages[chatId].push({

        sender: currentUser.id,
        text: message,
        time: new Date().toLocaleTimeString()

    });

    localStorage.setItem("vibely_messages", JSON.stringify(messages));

    $("messageInput").value = "";

    showMessages();

});


// =====================================
// SHOW MESSAGES
// =====================================

function showMessages() {

    const container = $("messages");

    container.innerHTML = "";

    if (!activeChat) {
        container.textContent = "Select a friend to start chatting.";
        return;
    }

    const chatId = [currentUser.id, activeChat].sort().join("_");

    const messages = getMessages()[chatId] || [];

    messages.forEach(msg => {

        const div = document.createElement("div");

        div.className =
            msg.sender === currentUser.id
                ? "message sent"
                : "message";

        const text = document.createElement("div");

        text.textContent = msg.text;

        const time = document.createElement("small");

        time.textContent = msg.time;

        div.append(text, time);

        container.appendChild(div);

    });

    container.scrollTop = container.scrollHeight;

}


// =====================================
// SAVE PROFILE
// =====================================

$("profileForm").addEventListener("submit", function(e) {

    e.preventDefault();

    currentUser.name = $("profileName").value.trim();

    currentUser.username = $("profileUsername").value.trim().replace(/^@/, "");

    currentUser.bio = $("profileBio").value.trim();

    updateUserInStorage();

    updateProfile();

    showToast("Profile updated!");

});


// =====================================
// PROFILE IMAGE
// =====================================

$("profileImage").addEventListener("change", function() {

    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showToast("Please select an image.");
        return;
    }

    if (file.size > 1024 * 1024) {
        showToast("Image must be smaller than 1 MB.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        currentUser.image = reader.result;

        updateUserInStorage();

        updateProfile();

    };

    reader.readAsDataURL(file);

});


// =====================================
// SHARE APP INVITATION
// =====================================

function getAppLink() {

    return window.location.origin + window.location.pathname;

}


async function shareApp() {

    const appLink = getAppLink();

    const invitation = `Hello Friend!

Join me on VIBELY.

Your Chat, Your Identity, Your World.

Connect with friends and enjoy your own chat world.

Join here: ${appLink}`;

    if (navigator.share) {

        try {

            await navigator.share({

                title: "Join VIBELY",

                text: invitation,

                url: appLink

            });

        } catch (error) {

            if (error.name !== "AbortError") {
                showToast("Unable to share invitation.");
            }

        }

    } else {

        await copyText(invitation);

    }

}


// =====================================
// WHATSAPP SHARE
// =====================================

function shareOnWhatsApp() {

    const appLink = getAppLink();

    const message = `Hello Friend! Join me on VIBELY.

Your Chat, Your Identity, Your World.

Join here: ${appLink}`;

    const url = "https://wa.me/?text=" + encodeURIComponent(message);

    window.open(url, "_blank", "noopener,noreferrer");

}


// =====================================
// COPY APP LINK
// =====================================

async function copyAppLink() {

    await copyText(getAppLink());

}


// =====================================
// COPY TEXT
// =====================================

async function copyText(text) {

    try {

        if (navigator.clipboard && window.isSecureContext) {

            await navigator.clipboard.writeText(text);

        } else {

            const textarea = document.createElement("textarea");

            textarea.value = text;

            document.body.appendChild(textarea);

            textarea.select();

            const copied = document.execCommand("copy");

            textarea.remove();

            if (!copied) throw new Error("Copy failed");

        }

        showToast("Copied successfully!");

    } catch (error) {

        window.prompt("Copy this text:", text);

    }

}


// =====================================
// DARK / LIGHT THEME
// =====================================

function toggleTheme() {

    document.body.classList.toggle("dark");

    const theme = document.body.classList.contains("dark")
        ? "dark"
        : "light";

    localStorage.setItem("vibely_theme", theme);

}

function loadTheme() {

    const theme = localStorage.getItem("vibely_theme");

    document.body.classList.toggle("dark", theme === "dark");

}


// =====================================
// BLOCK USER
// =====================================

function blockUser(userId) {

    if (currentUser.blocked.includes(userId)) return;

    currentUser.blocked.push(userId);

    currentUser.friends =
        currentUser.friends.filter(id => id !== userId);

    updateUserInStorage();

    showFriends();

    showBlockedUsers();

    showToast("User blocked!");

}


// =====================================
// UNBLOCK USER
// =====================================

function unblockUser(userId) {

    currentUser.blocked =
        currentUser.blocked.filter(id => id !== userId);

    updateUserInStorage();

    showBlockedUsers();

    showToast("User unblocked!");

}


// =====================================
// SHOW BLOCKED USERS
// =====================================

function showBlockedUsers() {

    const container = $("blockedUsers");

    container.innerHTML = "";

    currentUser.blocked.forEach(id => {

        const user = getUsers().find(u => u.id === id);

        if (!user) return;

        const card = document.createElement("div");

        card.className = "friend-card";

        const name = document.createElement("div");

        name.textContent = user.name;

        const button = document.createElement("button");

        button.textContent = "Unblock";

        button.onclick = () => unblockUser(id);

        card.append(name, button);

        container.appendChild(card);

    });

    if (!currentUser.blocked.length) {
        container.textContent = "No blocked users.";
    }

}


// =====================================
// ADMIN DASHBOARD
// =====================================

function updateAdmin() {

    const users = getUsers();

    $("totalUsers").textContent = users.length;

    $("onlineUsers").textContent =
        users.filter(u => u.online).length;

    $("offlineUsers").textContent =
        users.filter(u => !u.online).length;

    $("totalBlocked").textContent =
        users.reduce((total, u) => total + (u.blocked || []).length, 0);

    const container = $("adminUsers");

    container.innerHTML = "";

    users.forEach(user => {

        const div = document.createElement("div");

        div.className = "friend-card";

        div.textContent =
            `${user.name} | @${user.username} | ${user.id}`;

        container.appendChild(div);

    });

    if (!users.length) {
        container.textContent = "No registered users.";
    }

}


// =====================================
// LOGOUT
// =====================================

function logout() {

    if (!currentUser) return;

    currentUser.online = false;

    updateUserInStorage();

    currentUser = null;
    activeChat = null;

    $("appScreen").style.display = "none";
    $("authScreen").style.display = "flex";

    $("loginForm").reset();

    showToast("Logged out successfully!");

}


// =====================================
// MEDIA ATTACHMENT PREVIEW
// =====================================

$("mediaInput").addEventListener("change", function() {

    const file = this.files[0];

    if (!file) return;

    if (!activeChat) {
        showToast("Select a friend first!");
        this.value = "";
        return;
    }

    if (!file.type.startsWith("image/") &&
        !file.type.startsWith("video/")) {

        showToast("Only images and videos are supported.");

        this.value = "";
        return;

    }

    if (file.size > 5 * 1024 * 1024) {

        showToast("File must be smaller than 5 MB.");

        this.value = "";
        return;

    }

    showToast("Media selected. Uploading requires a backend.");

    this.value = "";

});


// =====================================
// SEARCH CHAT LIST
// =====================================

$("chatSearch").addEventListener("input", function() {

    const value = this.value.toLowerCase();

    document.querySelectorAll("#chatListContainer .friend-card")
        .forEach(card => {

            card.style.display =
                card.textContent.toLowerCase().includes(value)
                    ? "flex"
                    : "none";

        });

});


// =====================================
// APP START
// =====================================

function initApp() {

    loadTheme();

    const savedUser = getCurrentUser();

    if (savedUser) {

        const user = getUsers().find(u => u.id === savedUser.id);

        if (user) {

            currentUser = user;

            currentUser.online = true;

            updateUserInStorage();

            openApplication();

            return;

        }

    }

    $("authScreen").style.display = "flex";
    $("appScreen").style.display = "none";

}

initApp();