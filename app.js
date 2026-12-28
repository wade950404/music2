(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const audio = byId("audio");
  const toggle = byId("toggle");
  const hero = byId("hero-play");
  const seek = byId("seek");
  const volume = byId("volume");
  const repeat = byId("repeat");
  const mute = byId("mute");
  let lastVolume = 0.8;
  let seeking = false;
  audio.volume = 0.8;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }
  function fill(input, fraction) {
    input.style.setProperty("--fill", Math.max(0, Math.min(1, fraction || 0)) * 100 + "%");
  }
  function updatePlayback() {
    const playing = !audio.paused && !audio.ended;
    toggle.textContent = playing ? "Ⅱ" : "▶";
    toggle.setAttribute("aria-label", playing ? "暫停歌曲" : "播放歌曲");
    hero.querySelector(".play-icon").textContent = playing ? "Ⅱ" : "▶";
    hero.querySelector(".play-label").textContent = playing ? "暫停播放" : "播放歌曲";
    byId("status").textContent = playing ? "正在播放" : audio.ended ? "播放完畢" : audio.currentTime > 0 ? "已暫停" : "準備播放";
  }
  async function togglePlayback() {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
    } catch (error) {
      byId("status").textContent = "無法播放，請確認音檔存在";
    }
  }
  toggle.addEventListener("click", togglePlayback);
  hero.addEventListener("click", togglePlayback);
  ["play", "pause", "ended"].forEach(event => audio.addEventListener(event, updatePlayback));
  audio.addEventListener("error", () => { byId("status").textContent = "音檔載入失敗"; });
  function updateTime() {
    byId("elapsed").textContent = formatTime(audio.currentTime);
    byId("duration").textContent = formatTime(audio.duration);
    if (!seeking) {
      const fraction = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
      seek.value = Math.round(fraction * 1000);
      fill(seek, fraction);
    }
  }
  audio.addEventListener("loadedmetadata", updateTime);
  audio.addEventListener("durationchange", updateTime);
  audio.addEventListener("timeupdate", updateTime);
  seek.addEventListener("input", () => {
    seeking = true;
    const fraction = Number(seek.value) / 1000;
    fill(seek, fraction);
    if (Number.isFinite(audio.duration)) byId("elapsed").textContent = formatTime(fraction * audio.duration);
  });
  seek.addEventListener("change", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 1000 * audio.duration;
    seeking = false;
    updateTime();
  });
  repeat.addEventListener("click", () => {
    audio.loop = !audio.loop;
    repeat.setAttribute("aria-pressed", String(audio.loop));
    repeat.title = audio.loop ? "關閉循環播放" : "循環播放";
  });
  function updateVolume() {
    const level = audio.muted ? 0 : audio.volume;
    volume.value = level;
    fill(volume, level);
    mute.textContent = level === 0 ? "◖×" : "◖))";
    mute.setAttribute("aria-label", level === 0 ? "取消靜音" : "靜音");
    mute.title = level === 0 ? "取消靜音" : "靜音";
  }
  volume.addEventListener("input", () => {
    audio.muted = false;
    audio.volume = Number(volume.value);
    if (audio.volume > 0) lastVolume = audio.volume;
    updateVolume();
  });
  mute.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      if (audio.volume === 0) audio.volume = lastVolume || 0.8;
    } else {
      lastVolume = audio.volume;
      audio.muted = true;
    }
    updateVolume();
  });
  audio.addEventListener("volumechange", updateVolume);

  const excerpts = [
    ["은빛 종이 위에 그린 작은 길", "銀色紙頁上，畫著一條小路。"],
    ["돌고 돌아, 너에게로", "兜兜轉轉，走向你。"],
    ["잠시 멈춰 서로를 봐", "暫時停下腳步，看看彼此。"]
  ];
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function selectTab(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    const panel = byId("lyric-panel");
    panel.setAttribute("aria-labelledby", tabs[index].id);
    panel.querySelector(".korean").textContent = excerpts[index][0];
    panel.querySelector(".lyric-translation").textContent = excerpts[index][1];
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(index));
    tab.addEventListener("keydown", event => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        selectTab(next, true);
      }
    });
  });
  const dialog = byId("cover-dialog");
  byId("open-cover").addEventListener("click", () => dialog.showModal());
  byId("close-cover").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
  dialog.addEventListener("close", () => byId("open-cover").focus({ preventScroll: true }));

  const links = [...document.querySelectorAll(".nav-link")];
  const sections = links.map(link => document.querySelector(link.getAttribute("href")));
  function updateNav() {
    let current = 0;
    const threshold = window.innerHeight * 0.4;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) current = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) current = sections.length - 1;
    links.forEach((link, index) => {
      link.classList.toggle("active", index === current);
      if (index === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav);
  selectTab(0);
  updateTime();
  updateVolume();
  updatePlayback();
  updateNav();
})();
