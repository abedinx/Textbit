import el from "./selector.js";
import api from "./api.js";
import { navBtn } from "./templates.js";

const container = el("#container");
const authContainer = el("#auth-container");
const navItem = el(".nav-item");
const navIcon = el(".nav-icon");
const profileNav = el("#profile-icon");
const authMsg = el("#auth-msg");
const submitBtn = el("#submit");

let x = await api.post("/signin", {
    username: "amir",
    password: "1234"
});

let path = window.location.pathname;
if(path === '/') {
    let session = await api.get("/session");
    if (session.status === 200) {
        profileNav.html(session.userdata.fullname.charAt(0));
        container.show();
    }
    else {
        const fullname = el("#fullname");
        fullname.hide();
        submitBtn.text("Signin");
        authMsg.html('Not an user? &nbsp;<a href="/signup">Signup</a>');
        authContainer.show();
}
}
else if(path === "/signup") {
    submitBtn.text("Signup");
    authMsg.html('Already an user? &nbsp;<a href="/">Signin</a>');
    authContainer.show();
}

navItem.on("click", (e)=> {
    navIcon.removeClass("active");
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");
    element.firstElementChild.classList.add("active");
});