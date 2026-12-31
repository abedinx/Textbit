import el from "./selector.js";
import api from "./api.js";

const container = el("#container");
const profileNav = el("#profile-nav");
const searchBox = el("#search-box");
const postsNav = el("#posts-nav");
const chatsNav = el("#chats-nav");
const knownsNav = el("#knowns-nav");
const navItem = el(".nav-item");
const boxContent = el(".box-content");
const navIcon = el(".nav-icon");
const postsIcon = el("#posts-icon");
const chatsIcon = el("#chats-icon");
const knownsIcon = el("#knowns-icon");
const profileIcon = el("#profile-icon");

let user = {};

function post_active() {
    navIcon.removeClass("active");
    postsIcon.addClass("active");
    boxContent.hide();
    const postsCont = el("#posts-container");
    postsCont.show();
    searchBox.show();
}

function chat_active() {
    navIcon.removeClass("active");
    chatsIcon.addClass("active");
    boxContent.hide();
    const chatsCont = el("#chats-container");
    chatsCont.show();
    searchBox.show();
}

function known_active() {
    navIcon.removeClass("active");
    knownsIcon.addClass("active");
    boxContent.hide();
    const knownsCont = el("#knowns-container");
    knownsCont.show();
    searchBox.show();
}

function profile_active() {
    navIcon.removeClass("active");
    profileIcon.addClass("active");
    searchBox.hide();
    boxContent.hide();
    const profileCont = el("#profile-container");
    const profileHIcon = el("#profile-h-icon");
    if (user.profile === "default"){
        profileHIcon.addClass("default-profile");
        profileHIcon.html(user.fullname.charAt(0));
    }
    el("#profile-h-name").text(user.fullname);
    el("#profile-h-username").text("@"+user.username);
    el("#signout-btn").on("click", async () => {
        await api.get("/signout");
        window.location.reload();
    });
    profileCont.show();
}

export default function loadContent(session) {
    user = session.userdata;
    searchBox.raw.placeholder = "Search Username";
    if (user.profile === "default"){
        profileIcon.addClass("default-profile");
        profileIcon.html(user.fullname.charAt(0));
    }
    post_active();
    container.show();
}

navItem.on("click", (e)=> {
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");
    if (element === postsNav.raw) post_active();
    else if (element === chatsNav.raw) chat_active();
    else if (element === knownsNav.raw) known_active();
    else if (element === profileNav.raw) profile_active();
});