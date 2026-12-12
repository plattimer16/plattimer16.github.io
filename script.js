const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // visitor asked their system for less motion

// ===== STARS =====
// Drawn once onto a canvas fixed behind the page, redrawn when the window size changes.
const sky = document.querySelector(".stars");
function drawStars() {
  const r = devicePixelRatio || 1, w = innerWidth, h = innerHeight, c = sky.getContext("2d");
  sky.width = w * r; sky.height = h * r; c.scale(r, r);
  for (let i = 0; i < (w * h) / 2600; i++) {
    c.globalAlpha = 0.25 + Math.random() * 0.75;
    c.fillStyle = Math.random() < 0.15 ? "#ffe2b0" : "#e8ecff";
    c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() < 0.9 ? 0.7 : 1.3, 0, 7); c.fill();
  }
}
drawStars();
addEventListener("resize", drawStars);

// ===== HEADER: typewriter name =====
const h1 = document.querySelector("h1"), myName = h1.textContent;
if (!calm) {
  let i = 0;
  (function type() {
    h1.innerHTML = myName.slice(0, i) + '<span class="cursor" aria-hidden="true"></span>';
    if (i++ < myName.length) setTimeout(type, 70 + Math.random() * 50);
    else setTimeout(() => (h1.textContent = myName), 2400); // cursor blinks a moment, then goes
  })();
}

// ===== BOOKS =====
// Add a book: title, author, ISBN (back cover or Amazon page), and an optional note. Covers load from Open Library.
// reading: true gives it a "Reading now" tag. library.js puts these on the shelves of the 3D library.
const BOOKS = [
  { title: "Unbroken", author: "Laura Hillenbrand", isbn: "9781400064168", note: "", reading: true },
  { title: "The Way of Kings", author: "Brandon Sanderson", isbn: "978-0-7653-6527-9", note: "A story of courage and perseverance." },
  { title: "The Man Who Planted Trees", author: "Jean Giono", isbn: "9781570625381", note: "" },
  { title: "The Book Thief", author: "Markus Zusak", isbn: "978-0375842207", note: "" },
  { title: "The Man Who Solved The Market", author: "Gregory Zuckerman", isbn: "9780241309728", note: "" },
];
