(function () {
  // =========================================================================
  // 1. CONFIGURATION: IMAGES, SPEECH LINES & ABOUT PAGE LINK
  // =========================================================================
  const POSES = {
    waving: {
      src: "../smugy/smugy-waving.png",
      alt: "Smugy waving",
      text: "Hey there! Ready when you are.",
    },
    yesWaving: {
      src: "../smugy/smugy-waving.png",
      alt: "Smugy waving",
      text: "yes ?",
    },
    thinking: {
      src: "../smugy/smugy-thinking.png",
      alt: "Smugy thinking",
      text: "hmm...",
    },
    thinking2: {
      src: "../smugy/smugy-thinking2.png",
      alt: "Smugy thinking harder",
      text: "let me confirm something",
    },
    foundIt: {
      src: "../smugy/smugy-found-it.png",
      alt: "Smugy found it",
      text: "Aha! Got it!",
    },
    explaining: {
      src: "../smugy/smugy-explaining.png",
      alt: "Smugy explaining",
      text: "Here's how that works...",
    },
    confused: {
      src: "../smugy/smugy-confused.png",
      alt: "Smugy confused",
      text: "!!!",
    },
    waiting1: {
      src: "../smugy/smugy-waiting-user-Input.png",
      alt: "Smugy waiting for user input",
      text: "...",
    },
    waiting2: {
      src: "../smugy/smugy-waiting-user-Input2.png",
      alt: "Smugy still waiting for user input",
      text: "...",
    },
  };

  // Path to aboutSmugy.html in the root chatBot directory (from /style/chatPage.html)
  const ABOUT_SMUGY_HREF = "../aboutSmugy.html";

  // Greeting bubble shown with the big Smugy when the chat first opens
  const GREETING_TEXT =
    "Hello , I smugy ! I'm your assisstant ...what we are doing today";

  // =========================================================================
  // 2. RUNTIME STATE & TIMER HANDLES
  // =========================================================================
  let isRequestInFlight = false; // True while waiting for a response from the chat
  let isYesModeActive = false;   // True when user clicked sidebar Smugy to show "yes ?" + button
  let thinkingSlowTimer = null;  // Switches thinking -> thinking2 after 5s
  let foundTransitionTimer = null; // Switches foundIt -> explaining after 1s
  let idle20Timer = null;        // Switches to waiting1 after 20s of no input
  let idle30Timer = null;        // Switches to waiting2 after 30s of no input
  let currentPoseKey = "waving"; // Tracks which sidebar pose is currently active

  // =========================================================================
  // 3. STYLES FOR WELCOME SMUGY, SIDEBAR SMUGY, HEAD BUBBLE & SQUARE BUTTON
  // =========================================================================
  function injectStyles() {
    if (document.getElementById("smugy-on-chat-styles")) return;

    const style = document.createElement("style");
    style.id = "smugy-on-chat-styles";
    style.textContent = `
      /* Big centered Smugy when first opening the chat (scrolls with page) */
      .smugy-hero {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        margin-bottom: 18px;
        user-select: none;
      }

      /* Shared speech bubble style for both welcome Smugy and sidebar Smugy */
      .smugy-bubble {
        position: relative;
        max-width: 340px;
        background: #ffffff;
        color: #111827;
        border: 2px solid #111827;
        border-radius: 16px;
        padding: 10px 14px;
        font-size: 0.9rem;
        font-weight: 500;
        line-height: 1.4;
        text-align: center;
        margin-bottom: 12px;
        box-shadow: 0 4px 12px rgba(17, 24, 39, 0.08);
      }

      /* Little pointer triangle at the bottom of the speech bubble */
      .smugy-bubble::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -9px;
        transform: translateX(-50%) rotate(45deg);
        width: 14px;
        height: 14px;
        background: #ffffff;
        border-right: 2px solid #111827;
        border-bottom: 2px solid #111827;
      }

      .smugy-hero-img {
        width: 210px;
        height: auto;
        display: block;
        object-fit: contain;
        filter: drop-shadow(0 6px 12px rgba(17, 24, 39, 0.12));
      }

      /* Medium-sized Smugy container in the sidebar beneath Previous Chats */
      .smugy-sidebar-slot {
        margin-top: 20px;
        padding-top: 14px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        user-select: none;
      }

      /* Compact text bubble sitting right above ("on his head") the sidebar Smugy */
      .smugy-sidebar-bubble {
        max-width: 190px;
        padding: 7px 11px;
        font-size: 0.78rem;
        margin-bottom: 10px;
        border-radius: 13px;
        overflow-wrap: anywhere;
      }

      /* Clickable sidebar Smugy image */
      .smugy-sidebar-img {
        width: 132px;
        height: auto;
        display: block;
        object-fit: contain;
        cursor: pointer;
        transition: transform 0.15s ease;
        filter: drop-shadow(0 4px 10px rgba(17, 24, 39, 0.1));
      }

      .smugy-sidebar-img:hover {
        transform: scale(1.04);
      }

      /* Tiny clickable square saying "about Smugy" */
      .smugy-about-square {
        display: none;
        margin-top: 8px;
        padding: 6px 8px;
        background: #ffffff;
        color: #111827;
        border: 1.5px solid #111827;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: 600;
        line-height: 1.1;
        text-align: center;
        text-decoration: none;
        cursor: pointer;
        box-shadow: 0 2px 6px rgba(17, 24, 39, 0.08);
      }

      .smugy-about-square.is-visible {
        display: inline-block;
      }

      .smugy-about-square:hover {
        background: #111827;
        color: #ffffff;
      }
    `;
    document.head.appendChild(style);
  }

  // Helper to build an <img> element for a given pose key
  function createStickerImg(poseKey, className) {
    const pose = POSES[poseKey] || POSES.waving;
    const img = document.createElement("img");
    img.src = pose.src;
    img.alt = pose.alt;
    img.className = className;
    return img;
  }

  // Shows or hides the tiny "about Smugy" square button
  function setAboutSquareVisible(visible) {
    const aboutBtn = document.getElementById("smugyAboutSquare");
    if (!aboutBtn) return;
    aboutBtn.classList.toggle("is-visible", Boolean(visible));
  }

  // =========================================================================
  // 4. POSE & TEXT UPDATER
  // =========================================================================
  // Updates sidebar image, head bubble text, and visibility of "about Smugy"
  function setSidebarPose(poseKey, options = {}) {
    const { showAbout = false } = options;
    currentPoseKey = poseKey;
    isYesModeActive = poseKey === "yesWaving";

    const pose = POSES[poseKey] || POSES.waving;

    const sidebarImg = document.getElementById("smugySidebarImg");
    if (sidebarImg) {
      sidebarImg.src = pose.src;
      sidebarImg.alt = pose.alt;
    }

    const sidebarBubble = document.getElementById("smugySidebarBubble");
    if (sidebarBubble) {
      sidebarBubble.textContent = pose.text;
    }

    setAboutSquareVisible(showAbout);
  }

  // =========================================================================
  // 5. TIMERS: THINKING -> FOUND/EXPLAINING & IDLE WAITING (20s / 30s)
  // =========================================================================
  function clearTimers(options = {}) {
    const { keepFoundTransition = false } = options;

    if (thinkingSlowTimer) {
      clearTimeout(thinkingSlowTimer);
      thinkingSlowTimer = null;
    }
    if (!keepFoundTransition && foundTransitionTimer) {
      clearTimeout(foundTransitionTimer);
      foundTransitionTimer = null;
    }
    if (idle20Timer) {
      clearTimeout(idle20Timer);
      idle20Timer = null;
    }
    if (idle30Timer) {
      clearTimeout(idle30Timer);
      idle30Timer = null;
    }
  }

  // Starts/restarts the 20s and 30s idle timers when not waiting on a response
  function scheduleIdleTimers() {
    clearTimers({ keepFoundTransition: true });
    if (isRequestInFlight) return;

    // 20 seconds without user input -> waiting1 ("...")
    idle20Timer = setTimeout(() => {
      if (isRequestInFlight || isYesModeActive) return;
      if (foundTransitionTimer) {
        clearTimeout(foundTransitionTimer);
        foundTransitionTimer = null;
      }
      setSidebarPose("waiting1");
    }, 20000);

    // 30 seconds without user input -> waiting2 ("...")
    idle30Timer = setTimeout(() => {
      if (isRequestInFlight || isYesModeActive) return;
      if (foundTransitionTimer) {
        clearTimeout(foundTransitionTimer);
        foundTransitionTimer = null;
      }
      setSidebarPose("waiting2");
    }, 30000);
  }

  // Resets idle timers and exits "yes ?" mode when user interacts elsewhere
  function onUserActivity() {
    if (isRequestInFlight) return;

    if (idle20Timer) {
      clearTimeout(idle20Timer);
      idle20Timer = null;
    }
    if (idle30Timer) {
      clearTimeout(idle30Timer);
      idle30Timer = null;
    }

    if (
      isYesModeActive ||
      currentPoseKey === "waiting1" ||
      currentPoseKey === "waiting2"
    ) {
      setSidebarPose("waving", { showAbout: false });
    }

    scheduleIdleTimers();
  }

  // Handles clicking Smugy in the sidebar: waving + "yes ?" + tiny "about Smugy" square
  function onSidebarSmugyClick(event) {
    event.stopPropagation();
    if (isRequestInFlight) return;

    clearTimers();
    setSidebarPose("yesWaving", { showAbout: true });
  }

  // Called when a prompt is submitted: shows "thinking" first, then "thinking2" after 5s
  function startThinkingFlow() {
    isRequestInFlight = true;
    clearTimers();
    setSidebarPose("thinking", { showAbout: false });

    thinkingSlowTimer = setTimeout(() => {
      if (isRequestInFlight) {
        setSidebarPose("thinking2", { showAbout: false });
      }
    }, 5000);
  }

  // Called when a response finishes: shows "foundIt" for 1s, then "explaining" (or "confused" on error)
  function completeResponseFlow(hasError = false) {
    isRequestInFlight = false;
    clearTimers();

    if (hasError) {
      setSidebarPose("confused", { showAbout: false });
      scheduleIdleTimers();
      return;
    }

    setSidebarPose("foundIt", { showAbout: false });

    foundTransitionTimer = setTimeout(() => {
      foundTransitionTimer = null;
      if (!isRequestInFlight) {
        setSidebarPose("explaining", { showAbout: false });
        scheduleIdleTimers();
      }
    }, 1000);
  }

  // =========================================================================
  // 6. DOM MOUNTING & CHAT SHEET WATCHER
  // =========================================================================
  function mountWelcomeSmugy() {
    const welcomeArea = document.getElementById("welcomeArea");
    if (!welcomeArea || document.getElementById("smugyHero")) return;

    const hero = document.createElement("div");
    hero.id = "smugyHero";
    hero.className = "smugy-hero";

    const bubble = document.createElement("div");
    bubble.className = "smugy-bubble";
    bubble.textContent = GREETING_TEXT;

    const img = createStickerImg("waving", "smugy-hero-img");

    hero.appendChild(bubble);
    hero.appendChild(img);
    welcomeArea.prepend(hero);
  }

  function mountSidebarSmugy() {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar || document.getElementById("smugySidebarSlot")) return;

    const slot = document.createElement("div");
    slot.id = "smugySidebarSlot";
    slot.className = "smugy-sidebar-slot";

    const bubble = document.createElement("div");
    bubble.id = "smugySidebarBubble";
    bubble.className = "smugy-bubble smugy-sidebar-bubble";

    const img = createStickerImg("waving", "smugy-sidebar-img");
    img.id = "smugySidebarImg";
    img.title = "Click Smugy";
    img.addEventListener("click", onSidebarSmugyClick);

    const aboutSquare = document.createElement("a");
    aboutSquare.id = "smugyAboutSquare";
    aboutSquare.className = "smugy-about-square";
    aboutSquare.href = ABOUT_SMUGY_HREF;
    aboutSquare.textContent = "about Smugy";
    aboutSquare.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    slot.appendChild(bubble);
    slot.appendChild(img);
    slot.appendChild(aboutSquare);
    sidebar.appendChild(slot);

    setSidebarPose(currentPoseKey, { showAbout: false });
  }

  function syncStateFromPaper() {
    const paperSheet = document.getElementById("paperSheet");
    if (!paperSheet) return;

    const thinkingEl = paperSheet.querySelector(".entry-thinking");
    const errorEl = paperSheet.querySelector(".entry-error");

    if (thinkingEl) {
      if (!isRequestInFlight) {
        startThinkingFlow();
      }
      return;
    }

    if (isRequestInFlight) {
      completeResponseFlow(Boolean(errorEl));
    }
  }

  function bindEvents() {
    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const paperSheet = document.getElementById("paperSheet");

    if (chatForm) {
      chatForm.addEventListener("submit", () => {
        startThinkingFlow();
      });
    }

    ["keydown", "input", "focus", "click"].forEach((evtName) => {
      document.addEventListener(evtName, onUserActivity, { passive: true });
      if (chatInput) {
        chatInput.addEventListener(evtName, onUserActivity, { passive: true });
      }
    });

    if (paperSheet) {
      const observer = new MutationObserver(() => {
        syncStateFromPaper();
      });

      observer.observe(paperSheet, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    scheduleIdleTimers();
  }

  // =========================================================================
  // 7. INITIALIZATION
  // =========================================================================
  window.SmugyOnChat = {
    init() {
      injectStyles();
      mountWelcomeSmugy();
      mountSidebarSmugy();
      bindEvents();
      syncStateFromPaper();
    },
    setPose: setSidebarPose,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => window.SmugyOnChat.init());
  } else {
    window.SmugyOnChat.init();
  }
})();
