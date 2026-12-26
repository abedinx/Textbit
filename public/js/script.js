import el from "./selector.js";
import api from "./api.js";
import { navBtn } from "./templates.js";

const container = el("#container");
const navItem = el(".nav-item");
const navIcon = el(".nav-icon");
const profileNav = el("#profile-icon");

let x = await api.post("/signup", {
    fullname: "Md. Amir Abedin",
    username: "amir",
    password: "1234"
});

let session = await api.get("/session");
if (session.status === 200) {
    container.show();
    profileNav.html(session.userdata.fullname.charAt(0));
}

navItem.on("click", (e)=> {
    navIcon.removeClass("active");
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");
    element.firstElementChild.classList.add("active");
});