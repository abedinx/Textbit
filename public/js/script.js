import el from "./selector.js";
import api from "./api.js";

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

const navItem = el(".nav-item");

navItem.on("click", (e)=> {
    navItem.removeClass("active");
    const element = e.currentTarget;
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");

    setTimeout(() => {
        element.classList.add("active");
        element.classList.remove("animate");
    }, 400);


});