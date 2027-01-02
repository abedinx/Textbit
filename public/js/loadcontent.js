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
let currentState = {
    sideBox: "posts"
};

let knowns = [];

function post_active() {
    navIcon.removeClass("active");
    postsIcon.addClass("active");
    boxContent.hide();
    const postsCont = el("#posts-container");
    postsCont.show();
    currentState.sideBox = "posts";
    searchBox.show();
}

function chat_active() {
    navIcon.removeClass("active");
    chatsIcon.addClass("active");
    boxContent.hide();
    const chatsCont = el("#chats-container");
    currentState.sideBox = "chats";
    chatsCont.show();
    searchBox.show();
}

function known_active() {
    navIcon.removeClass("active");
    knownsIcon.addClass("active");
    boxContent.hide();
    const knownsCont = el("#knowns-container");
    currentState.sideBox = "knowns";
    knownsCont.show();
    searchBox.show();
}

function profile_active() {
    navIcon.removeClass("active");
    profileIcon.addClass("active");
    searchBox.hide();
    boxContent.hide();
    currentState.sideBox = "profile";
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

function known_search_item(item) {
    const profile = item.profile === "default" ? item.fullname.charAt(0) : "";
    const style = item.profile === "default" ? "":`style="background-image:url('${item.profile}');"`;
    const searched_item = `<div id="${item.username}" class="searched-item">
    <div class="searched-icon" ${style}>${profile}</div><div class="searched-name">${item.fullname}</div>
    <div class="searched-username">@${item.username}</div><div class="known-label">Known</div></div>`;
    return searched_item;
}

function search_item(item) {
    const profile = item.profile === "default" ? item.fullname.charAt(0) : "";
    const style = item.profile === "default" ? "":`style="background-image:url('${item.profile}');"`;
    const searched_item = `<div id="${item.username}" class="searched-item">
    <div class="searched-icon" ${style}>${profile}</div><div class="searched-name">${item.fullname}</div>
    <div class="searched-username">@${item.username}</div><div class="add-known-btn"></div></div>`;
    return searched_item;
}
function known_search_active(username) {
    boxContent.hide();
    const searchCont = el("#search-container");
    searchCont.html("");
    knowns.forEach((item, index) => {
        if (item.username.includes(username)) {
            searchCont.append(known_search_item(item));
        }
    });
    searchCont.show();
}
function search_active(res) {
    boxContent.hide();
    const searchCont = el("#search-container");
    if (res.status === 404) {
        searchCont.addClass("empty-search");
        searchCont.html("No user found");
        console.log(res);
    }
    else {
        searchCont.removeClass("empty-search");
        searchCont.html(search_item(res));
    }
    searchCont.show();
}

export default function loadContent(session) {
    user = session.userdata;
    knowns = session.knownList;
    console.log(knowns);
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

searchBox.on("input", () => {
    const input = searchBox.raw.value;
    const cs = currentState.sideBox;
    if (input != "") known_search_active(input);
    else if (cs === "posts") post_active();
    else if (cs === "chats") chat_active();
    else if (cs === "knowns") known_active();
    else profile_active();
});

searchBox.on("keydown", async (e) => {
    if (e.key === "Enter") {
        const input = searchBox.raw.value;
        if (input != "") {
            const res = await api.post("/search", {
                username: input
            });
            search_active(res);
        }
    }
});