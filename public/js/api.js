const api = {
  post: async (api, data) => {
    try {
      const res = await fetch(api, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if(!res.ok) return {status:404, msg: "Internal error occured"};
      return await res.json();
    } catch(err) {return {msg:"Network error"};}
  },

  get: async (api) => {
    try {
      const res = await fetch(api);
      return await res.json();
    } catch(err) {return { msg: "Network error" };}
  },

  send: async (content, receiver) => {
    const res = await api.post("/send", { receiver, content });
    return res.status === 200 ? 1 : 0;
  },

  session: async () => {
    const res = await api.get("/session");
    return res;
  }
}

export default api;