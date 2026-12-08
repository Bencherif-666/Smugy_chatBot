const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");

let win;

const verifyPassword = function (password, userName) {
  return password === "user" && userName === "user";
};

async function handleApiRequest(prompt) {
  const { GoogleGenAI } = await import("@google/genai");
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY environment variable.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
  });

  return response.text;
}


app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 900,
    height: 650,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  win.loadFile(path.join(__dirname, "style", "signIn.html"));
});

ipcMain.handle("auth:login", (_event, { userName, password }) => {
  const isValid = verifyPassword(password, userName);

  if (isValid && win) {
    win.loadFile(path.join(__dirname, "style", "chatPage.html"));
  }

  return { ok: isValid };
});

ipcMain.handle("chat:ask", async (_event, prompt) => {
  try {
    const reply = await handleApiRequest(prompt);
    return { ok: true, reply };
  } catch (err) {
    return { ok: false, error: err.message || "API request failed." };
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
