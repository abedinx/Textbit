import el from "./selector.js";
import api from "./api.js";

const cont = el("#cont");
let x = api.session();
console.log(x);

cont.text("Hello").on("click", async ()=>{
    const data = await api.post("/signup", {
        username: "tucker",
        fullname: "Mr. Catman",
        password: "12345"
    });

    if(data.status === 400) console.log(data.msg);
});