import el from "./selector.js";
import api from "./api.js";
import { navBtn } from "./templates.js";

const navItem = el(".nav-item");
const navIcon = el(".nav-icon");
const profileNav = el("#profile-icon");

let fn = "Md. Amir Abedin";
profileNav.html(fn.charAt(0));

navItem.on("click", (e)=> {
    navIcon.removeClass("active");
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");
    element.firstElementChild.classList.add("active");
});