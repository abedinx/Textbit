import el from "./selector.js";
import api from "./api.js";
import { navBtn } from "./templates.js";

const cont = el("#cont");
let x = api.session();
console.log(x);

cont.text("Meow").on("click", async ()=>{
    const data = await api.post("/signup", {
        username: "tucker",
        fullname: "Mr. Catman",
        password: "12345"
    });

    if(data.status === 400) console.log(data.msg);
});

const navBar = el("#nav-bar");
navBar.html(navBtn("posts")+navBtn("chats")+navBtn("knowns")+navBtn("profile"));

const navItem = el(".nav-item");
const navIcon = el(".nav-icon");

navItem.on("click", (e)=> {
    navItem.removeClass("active");
    navIcon.removeClass("active");
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");

    setTimeout(() => {
        element.classList.add("active");
        element.firstElementChild.classList.add("active");
        element.classList.remove("animate");
    }, 400);


});