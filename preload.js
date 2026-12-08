const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("authAPI", {
  login: (credentials) => ipcRenderer.invoke("auth:login", credentials),
});

contextBridge.exposeInMainWorld("chatAPI", {
  askGemini: (prompt) => ipcRenderer.invoke("chat:ask", prompt),
});
