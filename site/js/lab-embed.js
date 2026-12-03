// A laboratory experiment alone in a page (lab-embed.html#<experiment>[/<mission>][?lang=en]), framed by the university
// lessons: the inline mode of a chapter page, the theme the reader chose, and the page height sent to the frame's owner
// ({type: 'lab-embed-height', ref, height}) so the frame grows with the experiment instead of scrolling inside the lesson.
import { mountExperiment } from "./lab/mount.js";

const raw = decodeURIComponent(location.hash.slice(1));
const [ref, query = ""] = raw.split("?");
const lang = new URLSearchParams(query).get("lang") === "en" ? "en" : "fr";
document.documentElement.lang = lang;
const host = document.querySelector(".lab2-host");
mountExperiment(host, ref, { mode: "inline", lang, href: (r) => `./index.html#lab/${r}` });
// Links to the site (the full laboratory) leave the frame.
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (a && a.getAttribute("href").startsWith("./index.html")) a.target = "_top";
});

// Theme: follow the reader's choice when the lesson changes it (same storage key as the site and the lessons).
addEventListener("storage", (e) => {
  if (e.key === "maths-explorer-theme" && (e.newValue === "jour" || e.newValue === "nuit")) document.documentElement.dataset.theme = e.newValue;
});
addEventListener("message", (e) => {
  if (e.source === parent && e.data?.type === "lab-embed-theme" && (e.data.theme === "jour" || e.data.theme === "nuit")) document.documentElement.dataset.theme = e.data.theme;
});

// Height: reported on every change of the page's size.
let last = 0;
const report = () => {
  const height = Math.ceil(document.documentElement.scrollHeight);
  if (height === last || parent === window) return;
  last = height;
  parent.postMessage({ type: "lab-embed-height", ref, height }, "*");
};
if (typeof ResizeObserver === "function") new ResizeObserver(report).observe(document.body);
addEventListener("load", report);
setTimeout(report, 400);
