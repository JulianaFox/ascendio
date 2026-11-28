localStorage.removeItem("animate");
const makeSmth = document.querySelector(".folder.smth");
const roadMap = document.querySelector(".folder.roadMap");
const PAGES = document.querySelectorAll(".PAGE");
const backBtn = document.querySelectorAll(".backBtn");
const SMTHbtn = document.querySelector(".SMTHbtn");
const modes = document.querySelectorAll(".modes");
const opt = document.querySelector(".opt");
const modalW = document.querySelector(".modalW");
const roadMapLeague = document.querySelector(".roadmapLogo");
const roadMapBtn = document.querySelector("button.roadMap");
const progressBar = document.querySelector(".progressBar");
const underPB = document.querySelector(".underProgressBar");
const romanNumbers = document.querySelectorAll(".romanNumbers");
const roadMapIcon = document.querySelector(".roadMapIcon");
const filledArea = document.querySelector(".filled");
const lostArea = document.querySelector(".lost");
const resultsBoard = document.querySelector(".resultsBoard");
const present = document.querySelectorAll(".presentsArea>img");
const star = document.querySelector(".star");
const leagueView = document.querySelectorAll(".leagueView");
const closed_omega = document.querySelector("#closed_omega");
const seasonMessage = document.querySelector(".finish_season");
var curr = 0;
var demonstrateCurr = 0;
var maxValue = JSON.parse(localStorage.getItem("maxValue"));
var tempVar = JSON.parse(localStorage.getItem("newSeason")) || [];
const temp_btn = document.querySelectorAll(".temp_btn");

//...
const presents = {
  2000: {
    reward: "Relax and do nothing for an hour.",
    id: 3,
  },
  2250: {
    reward: "Play minecraft for an hour.",
    id: 1,
  },
  2760: {
    reward: "Start studying chess.",
    id: 2,
  },
  3500: {
    reward: "Complete and publish your fursona.",
    id: 1,
  },
  4515: {
    reward: "Play Atomic Heart.",
    id: 2,
  },
  5000: {
    reward: "Start studying soldering.",
    id: 0,
  },
  5625: {
    reward: "Wake up at 5:00.",
    id: 1,
  },
  6915: {
    reward: "Buy something related to 'Furry'.",
    id: 2,
  },
  7499: {
    reward: "Do nothing during the day.",
    id: 3,
  },
  10000: {
    reward: "FEEL THIS VIBE and be Yourself.",
    id: 1,
  },
};
const leagueSystem = {
  0: {
    reward: 85,
    punishment: 0,
    presents: [],
  },
  1: {
    reward: 75,
    punishment: 40,
    punishmentMin: 10,
    presents: [3],
  },
  2: {
    reward: 55,
    punishment: 55,
    punishmentMin: 35,
    presents: [1, 2],
  },
  3: {
    reward: 50,
    punishment: 110,
    presents: [1, 2],
  },
  4: {
    reward: 45,
    punishment: 150,
    presents: [0, 1, 2, 3],
  },
  5: {
    reward: 40,
    punishment: 300,
    presents: [],
  },
  6: {
    reward: 3,
    punishment: 0,
    presents: [],
  },
};

seasonStarted();
makeSmth.onclick = function () {
  curr = currentDetector();
  rating();
  PAGES[0].classList.add("hidden");
  PAGES[1].classList.remove("hidden");
};

roadMap.onclick = function () {
  PAGES[0].classList.add("hidden");
  PAGES[2].classList.remove("hidden");
  openLeague();
};

Rate.onchange = rating;

backBtn.forEach((btn) => {
  btn.addEventListener("click", () => {
    stop_canvas();
    demonstrateCurr = 0;
    PAGES.forEach((page, i) => {
      if (i != 0) {
        page.classList.add("hidden");
      } else {
        page.classList.remove("hidden");
      }
    });
  });
});
star.addEventListener("click", () => {
  PAGES[0].insertAdjacentHTML(
    "afterbegin",
    `<div style="display: flex; justify-content: center; align-items: center;" class="modalW star" id='temp_001'>
    <div id="close_btn" class="close">X</div>
      <div class="box">
      <h1 style="font-size: 45px;text-align: center;">This is your story:</h1>
      <br>
      <div style="width: 700px; height: 250px; overflow-y: scroll;" id="scroll_elem"></div>
      </div>
    </div>`
  );
  let close_btn = document.querySelector("#close_btn");
  let elems = JSON.parse(localStorage.getItem("makeSmth")) || 0;
  if (elems) {
    elems.forEach((element) => {
      scroll_elem.innerHTML += `<div class="review"><h1 style="width: 520px;white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${
        element.title
      }</h1> <span style="color: ${
        element.mode == "+" ? "green" : "red"
      };font-size: 25px;font-weight: bold;">[${element.mode}]</span></div>`;
    });
  }
  close_btn.addEventListener("click", () => {
    let temp_001 = document.querySelector("#temp_001");
    temp_001.remove();
  });
});

modes.forEach((mode, i) => {
  mode.addEventListener("click", () => {
    changeMode(i);
  });
});

roadMapBtn.onclick = function () {
  let newSeason = {
    points: 0,
    maxPoints: 0,
    collectedPresents: [],
    expired: Math.floor(Date.now() / 1000) + 2160000,
    promoted: false,
  };
  localStorage.setItem("newSeason", JSON.stringify(newSeason));
  tempVar = newSeason;
  seasonStarted();
};

SMTHbtn.addEventListener("click", () => {
  if (
    Title.value.trim() != "" &&
    Details.value.trim() != "" &&
    Rate.value != ""
  ) {
    alert("Sent");
    let listMS = JSON.parse(localStorage.getItem("makeSmth")) || [];
    let mode = Rate.placeholder == "Your rate" ? "+" : "-";
    listMS.push({
      title: Title.value,
      mode: mode,
    });
    localStorage.setItem("makeSmth", JSON.stringify(listMS));
    if (mode == "+") {
      tempVar.points += Number(Rate.value);
      if (tempVar.points >= tempVar.maxPoints) {
        tempVar.maxPoints = tempVar.points;
      }
    } else {
      tempVar.points -= Number(Rate.value);
    }
    saveData();
    Title.value = "";
    Details.value = "";
    Rate.value = "";
  } else {
    alert("Please enter all data");
  }
});
opt.addEventListener("click", () => {
  if (localStorage.getItem("animate") == "true") return;

  localStorage.removeItem("animate");
  anime("dropdown");
  modalW.classList.remove("hidden");
  let reminderSection = document.querySelector(".reminderSection");
  let input = document.querySelector("input.dropper");
  let btn = document.querySelector(".dropperBtn");
  let removeBtn = [];
  let reminders = JSON.parse(localStorage.getItem("reminders")) || [];
  async function loadReminders() {
    reminderSection.innerHTML = "";
    reminders.forEach((element) => {
      reminderSection.innerHTML += `<div class="dropper">
            <h3>${element}</h3>
            <div class="dropperBtn red"><span>-</span></div>
          </div>`;
    });
    removeBtn = document.querySelectorAll(".dropperBtn.red");
    removeBtn.forEach((elem, i) => {
      elem.addEventListener("click", function handleRemove() {
        let currentBlock = document.querySelectorAll(".dropper");
        currentBlock[i].remove();
        elem.remove();
        reminders.splice(i, 1);
        localStorage.setItem("reminders", JSON.stringify(reminders));
        loadReminders();
      });
    });
  }
  if (reminders) {
    loadReminders();
  }
  btn.addEventListener("click", () => {
    if (input.value.trim() != "") {
      reminders.push(input.value);
      loadReminders();
      localStorage.setItem("reminders", JSON.stringify(reminders));
      input.value = "";
    }
  });
});
modalW.addEventListener("click", (e) => {
  if (e.target === modalW && localStorage.getItem("animate") != "true") {
    modalW.classList.add("hidden");
    anime("dropdown_close");
  }
});
//?Functions
function changeMode(mode) {
  if (mode == 0) {
    Details.placeholder = "Write your details...";
    SMTHbtn.classList.remove("red");
    Title.classList.remove("red");
    Rate.placeholder = "Your rate";
    modes[0].classList.add("sel");
    modes[1].classList.remove("sel");
  } else {
    Details.placeholder = "What have you done?";
    SMTHbtn.classList.add("red");
    Title.classList.add("red");
    Rate.placeholder = "Minus rating";
    modes[0].classList.remove("sel");
    modes[1].classList.add("sel");
  }
  rating();
}
function rating() {
  if (curr == -1) return;

  let value = Rate.value;
  let punishmentMin = leagueSystem[curr]?.punishmentMin || -1;
  let punishment = leagueSystem[curr].punishment;
  let reward = leagueSystem[curr].reward;
  if (Rate.placeholder == "Your rate") {
    maximum = reward;
    minimum = 0;
  } else {
    maximum = punishment;
    minimum = punishmentMin == -1 ? punishment : punishmentMin;
  }
  value = Math.max(minimum, Math.min(value, maximum));
  if (Rate.value != value) {
    Rate.value = value;
  }
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function anime(id) {
  localStorage.setItem("animate", "true");
  let line = document.querySelectorAll(".dropdown-line");
  let dropdownBlock = document.querySelector(".f45");
  switch (id) {
    case "dropdown":
      line[1].style.transform = `translateX(100px)`;
      await sleep(300);
      line[0].style.transform = "translate(0, 20px) rotate(45deg)";
      line[2].style.transform = "translate(0, -25px) rotate(-45deg)";
      dropdownBlock.style.opacity = 1;
      break;
    case "dropdown_close":
      line[0].style.transform = "";
      line[2].style.transform = "";
      dropdownBlock.style.opacity = 0;
      await sleep(300);
      line[1].style.transform = "";
      break;

    default:
      break;
  }
  localStorage.removeItem("animate");
}
function seasonStarted() {
  if (maxValue?.points >= 10000) {
    seasonMessage.textContent = "Season is already over";
    localStorage.removeItem("newSeason");
    let seasonEnds = document.querySelectorAll(".seasonEnds");
    seasonEnds[0].textContent = "Finished!";
    seasonEnds[1].textContent = "Finished!";
    roadMapBtn.outerHTML = `<h1 style='color: orange;font-size: 45px;'>Season ended on ${maxValue.date}</h1>`;
    return;
  }
  let time = JSON.parse(localStorage.getItem("newSeason"))?.expired || false;
  if (time) {
    roadMapBtn.remove();
    document.querySelectorAll(".finish_season").forEach((el) => el.remove());
    document
      .querySelectorAll(".start_season")
      .forEach((el) => el.classList.remove("hidden"));
    let seasonEnds = document.querySelectorAll(".seasonEnds");
    let time2 = time;
    let krasivo = false;
    roadMapIcon.style.transform = "scale(0.7)";
    openLeague();
    function updateTime() {
      time = time2 - Math.floor(Date.now() / 1000);

      let timeF = [86400, 3600, 60, 1];
      let timeF_let = ["d.", "h.", "m.", "s."];
      let unit = [];
      for (let i = 0, helper = time; i < 4; i++) {
        if (unit.length == 2) break;
        let checker = Math.floor(helper / timeF[i]);

        if (checker >= 1) {
          helper -= checker * timeF[i];
          unit.push(checker + ` ${timeF_let[i]}`);
        }
      }
      unit[1] = unit[1] == undefined ? "" : unit[1];

      let msg = `${unit[0]} ${unit[1]}`;
      if (unit[0] == undefined && !krasivo) {
        krasivo = 4;
        if (tempVar.points >= 10000) {
          const today = new Date();

          const day = String(today.getDate()).padStart(2, "0");
          const month = String(today.getMonth() + 1).padStart(2, "0");
          const year = String(today.getFullYear()).slice(-2);
          let data = { points: tempVar.points, date: `${day}.${month}.${year}` };
          localStorage.setItem("maxValue", JSON.stringify(data));
        }
      }
      if (krasivo) {
        krasivo--;
        msg = "0s.";
        if (!krasivo) {
          localStorage.removeItem("newSeason");
          location.reload();
        }
      }
      seasonEnds[0].textContent = msg;
      seasonEnds[1].textContent = msg;
    }
    updateTime();
    setInterval(() => {
      updateTime();
    }, 1000);
  }
}
function currentDetector() {
  let NS = tempVar;
  let points = NS?.points;
  let currentNumberOfLeague = [0, 1000, 2000, 3000, 5000, 7500, 10000];
  curr = -1;
  for (let i = 0; i < currentNumberOfLeague.length; i++) {
    if (points >= currentNumberOfLeague[i]) curr = i;
    else break;
  }
  return curr;
}
function saveData() {
  localStorage.setItem("newSeason", JSON.stringify(tempVar));
}
async function openLeague() {
  let temp_omega = document.querySelector(".omegaValue");
  if (temp_omega) {
    temp_omega.remove();
  }
  present.forEach((element) => {
    element.src = "/img/present.png";
  });
  leagueView[0].classList.add("hidden");
  leagueView[1].classList.add("hidden");
  if (maxValue?.points >= 10000) {
    tempVar = JSON.parse(
      `{"points":${maxValue.points},"maxPoints":0,"collectedPresents":["2000","2250","2760","3500","4515","5000","5625","6915","7499","10000"],"expired":1733009239,"promoted":true}`
    );
  }
  let NS = tempVar;

  let points = NS?.points;
  let maxPoints = NS?.maxPoints;
  let promoted = NS?.promoted;
  let collectedPresents = NS?.collectedPresents;

  if (points < 0) points = 0;

  if (maxPoints >= 3000 && points < 3000) {
    points = 3000;
    NS.points = points;
  }

  if (points == undefined) return;
  let icons = [
    "sprout_rank.png",
    "beginner_rank.png",
    "adventuress_rank.png",
    "foxie_rank.png",
    "enthusiast_rank.png",
    "cosmo_rank.png",
    "omega_closed.png",
  ];
  curr = -1;
  let currentNumberOfLeague = [0, 1000, 2000, 3000, 5000, 7500, 10000];
  let Background = [
    "radial-gradient(52.94% 64.72% at 50% 50%, rgb(255, 255, 255) 0%, rgb(0, 255, 133) 100%)",
    "radial-gradient(52.94% 64.72% at 50% 50%, rgb(255, 255, 255) 0%, rgb(0, 41, 255) 100%)",
    "radial-gradient(52.94% 64.72% at 50% 50%, rgb(255, 255, 255) 0%, rgb(255, 0, 0) 100%)",
    "radial-gradient(52.94% 64.72% at 50% 50%, rgb(255, 255, 255) 0%, rgb(0, 0, 0) 100%)",
    "radial-gradient(76.87% 75.51% at 50% 50%, rgb(0, 163, 255) 0%, rgb(0, 46, 71) 53.46686840057373%, rgb(0, 0, 0) 100%)",
  ];
  for (let i = 0; i < currentNumberOfLeague.length; i++) {
    if (points >= currentNumberOfLeague[i]) curr = i;
    else break;
  }
  if (points >= 3000) {
    curr = demonstrateCurr + curr;
  }

  roadMapIcon.src = "/img/" + icons[curr];

  if (points >= 3000) {
    leagueView[1].classList.remove("hidden");
    if ([4, 5].includes(curr)) {
      leagueView[0].classList.remove("hidden");
      leagueView[1].classList.remove("hidden");
    } else if (curr == 6) {
      leagueView[0].classList.remove("hidden");
      leagueView[1].classList.add("hidden");
    }
    canvas.classList.remove("hidden");
    set_icon(curr);
    init_canvas();
    let start = 3;
    if (curr == 6) {
      if (points < 10000) {
        closed_omega.classList.remove("hidden");
        canvas.classList.add("hidden");
        PAGES[2].style.background = Background[3];
      } else {
        roadMapIcon.insertAdjacentHTML(
          "afterend",
          `<h2 class='omegaValue'>${points}<span style="color: white;"> XP</span></h2>`
        );
        PAGES[2].style.background = Background[4];
        roadMapIcon.src = "/img/omega_love.png";
        roadMapIcon.style.transform = "scale(1)";
      }
      progressBar.classList.add("hidden");
      romanNumbers.forEach((element) => {
        element.classList.add("hidden");
      });
    } else {
      roadMapIcon.style.transform = "scale(0.7)";
      closed_omega.classList.add("hidden");
      PAGES[2].style.background = Background[curr - start];
      progressBar.classList.remove("hidden");
      if (romanNumbers[0].classList.contains("hidden")) {
        romanNumbers.forEach((element) => {
          element.classList.remove("hidden");
        });
      }
    }
  }
  for (const element of Object.keys(presents)) {
    if (points >= 3000 && !promoted && collectedPresents.length > 2) {
      NS.promoted = true;
      promoted = true;
      await promotionModal();
    }
    if (
      points >= element &&
      !collectedPresents.includes(element) &&
      !document.getElementById("temp_001")
    ) {
      collectedPresents.push(element);
      await showPresentModal(presents[element].reward);
    }
  }

  const collectedInRange = collectedPresents.filter((number) => {
    const num = Number(number);
    return (
      num >= currentNumberOfLeague[curr] &&
      num <= currentNumberOfLeague[curr + 1]
    );
  });
  for (let i = 0; i < collectedInRange.length; i++) {
    let a = collectedInRange[i];
    present[presents[a].id].src = "/img/present_ticked.png";
  }

  let filledMax = currentNumberOfLeague[curr + 1] - currentNumberOfLeague[curr];
  let filledMin = points - currentNumberOfLeague[curr];
  if (points < currentNumberOfLeague[curr]) filledMin = 0;
  let lostMin = maxPoints - currentNumberOfLeague[curr];
  if (lostMin > filledMax) lostMin = filledMax;
  let percentage_filled = Math.round((filledMin / filledMax) * 100);
  let percentage_lost = Math.round(((lostMin - filledMin) / filledMax) * 100);
  if (percentage_lost < 0) percentage_lost = 0;
  filledArea.style.width = percentage_filled + "%";
  lostArea.style.width = percentage_lost + "%";
  resultsBoard.textContent = points;
  for (let i = 0; i < present.length; i++) {
    present[i].classList.add("hidden_passive");
  }
  if (curr != 6) {
    leagueSystem[curr].presents.forEach((i) => {
      present[i].classList.remove("hidden_passive");
    });
  }
  if (filledArea.getBoundingClientRect().right != 0) {
    let boardMax = filledArea.getBoundingClientRect().right;
    let boardMin = filledArea.getBoundingClientRect().left;
    resultsBoard.style.marginLeft =
      -5 - resultsBoard.offsetWidth / 2 + (boardMax - boardMin) + "px";
  }
  if (curr == -1) {
    localStorage.removeItem("newSeason");
    location.reload();
  }
  saveData();
}
temp_btn[0].addEventListener("click", () => {
  //+
  tempVar.points += leagueSystem[curr].reward;
  if (tempVar.points >= tempVar.maxPoints) {
    tempVar.maxPoints = tempVar.points;
  }
  openLeague();
});
temp_btn[1].addEventListener("click", () => {
  //-
  tempVar.points -= leagueSystem[curr].punishment;
  openLeague();
});
leagueView.forEach((element, i) => {
  element.addEventListener("click", () => {
    demonstrateCurr = i == 0 ? demonstrateCurr - 1 : demonstrateCurr + 1;
    openLeague();
  });
});
function showPresentModal(msg) {
  return new Promise((resolve) => {
    PAGES[2].insertAdjacentHTML(
      "afterbegin",
      `<div style="display: flex; justify-content: center; align-items: center;flex-direction: column;" class="modalW black" id='temp_001'>
      <h1 style="color: #33ff00;font-size: 65px;letter-spacing: 3px;">!Present achieved!</h1>
      <br>
      <br>
      <img width="350px" src="/img/present.png">
      </div>`
    );
    let temp_001 = document.querySelector("#temp_001");
    temp_001.addEventListener("click", async () => {
      temp_001.remove();
      await showRewardModal(msg);
      resolve();
    });
  });
}
function showRewardModal(msg) {
  return new Promise((resolve) => {
    PAGES[2].insertAdjacentHTML(
      "afterbegin",
      `<div style="display: flex; justify-content: center; align-items: center; gap: 4%;" class="modalW present" id='temp_002'>
        <img width="350px" src="/img/present_power.png">
        <div id="temp_box" class="box">${msg}</div>
      </div>`
    );
    let temp_002 = document.querySelector("#temp_002");
    setTimeout(() => {
      temp_box.style.opacity = 1;
      temp_box.style.left = "0px";
    }, 100);
    setTimeout(() => {
      temp_002.addEventListener("click", () => {
        temp_002.remove();
        resolve();
      });
    }, 1000);
  });
}
function promotionModal() {
  let special = "Cook something delicious";
  return new Promise((resolve) => {
    PAGES[2].insertAdjacentHTML(
      "afterbegin",
      `<div style="display: flex; justify-content: center; align-items: center; flex-direction: column;" class="modalW promotion" id='temp_001'>
        <div style="display: flex;justify-items: center;align-items: center;transition: .3s;" class="anim_promotion" id="prom_anim">
          <img style="transform: scaleX(-1);" src="/img/graduated.png">
          <h1 style="color: #FF7A00;font-size: 55px;margin: 0 30px;font-weight: 900;">Congratulation on<br> your promotion!</h1>
          <img src="/img/graduated.png">
        </div>
        <div style="transition: .4s;" class="anim_present" id="prom_anim2">
          <div class="presentCircle">
            <img width="130px" src="/img/present.png">
          </div>
          <h1 style="color: white; font-size: 55px; colo: white;margin-top: 20px;">Special gift</h1>
        </div>
      </div>`
    );
    setTimeout(() => {
      prom_anim.classList.remove("anim_promotion");
      prom_anim2.classList.remove("anim_present");
    }, 100);
    setTimeout(() => {
      temp_001.addEventListener("click", async () => {
        temp_001.remove();
        await showRewardModal(special);
        resolve();
      });
    }, 1000);
  });
}
