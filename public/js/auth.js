import el from "./selector.js";
import api from "./api.js";
import loadContent from "./loadcontent.js";

const authContainer = el("#auth-container");
const authMsg = el("#auth-msg");
const submitBtn = el("#submit");
const fullname = el("#fullname");
const username = el("#username");
const password = el("#password");
const authError = el("#auth-error");

let path = window.location.pathname;
fullname.on("keydown", (e) => {
    if (e.key === "Enter") {
        if (fullname.raw.value) username.raw.focus();
    }
});
username.on("keydown", (e) => {
    if (e.key === "Enter") {
        if (username.raw.value) password.raw.focus();
    }
});

async function submit() {
    if (path === "/") {
        const res = await api.post("/signin", {
            username: username.raw.value,
            password: password.raw.value
        });
        if (res.status === 200) window.location.reload();
        else {
            authError.show().text("Invalid Credentials!");
        }
    }
    else {
        const res = await api.post("/signup", {
            fullname: fullname.raw.value,
            username: username.raw.value,
            password: password.raw.value
        });
        if (res.status === 200) window.location.replace("/");
        else {
            authError.show().text("Account Creation Failed!");
        }
    }
}

function submitHandler() {
    const fn = path === "/" || fullname.raw.value;
    if (fn && username.raw.value && password.raw.value) submit();
    else {
        !fn && fullname.addClass("auth-input-error");
        !username.raw.value && username.addClass("auth-input-error");
        !password.raw.value && password.addClass("auth-input-error");
    }
}
password.on("keydown", (e) => {if (e.key === "Enter") submitHandler();});

submitBtn.on("click", () => submitHandler());

fullname.on("focus", () => {
    fullname.removeClass("auth-input-error");
});
username.on("focus", () => {
    username.removeClass("auth-input-error");
});
password.on("focus", () => {
    password.removeClass("auth-input-error");
});
if(path === '/') {
    let session = await api.get("/session");
    if (session.status === 200) loadContent(session);
    else {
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