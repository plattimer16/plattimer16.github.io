// ===== BOOKS =====
// Add a book: title, author, ISBN (back cover or Amazon page), and an optional note. Covers load from Open Library.
// reading: true gives it a "Reading now" tag and puts it first.
const BOOKS = [
  { title: "Unbroken", author: "Laura Hillenbrand", isbn: "9781400064168", note: "", reading: true },
  { title: "The Way of Kings", author: "Brandon Sanderson", isbn: "978-0-7653-6527-9", note: "A story of courage and perseverance." },
  { title: "The Man Who Planted Trees", author: "Jean Giono", isbn: "9781570625381", note: "" },
  { title: "The Book Thief", author: "Markus Zusak", isbn: "978-0375842207", note: "" },
  { title: "The Man Who Solved The Market", author: "Gregory Zuckerman", isbn: "9780241309728", note: "" },
];
const COLORS = ["#2E4A62", "#6A3B33", "#3D5A45", "#5A4A6E", "#7A5A2E", "#3B4250"];
const shelf = document.getElementById("shelf");
BOOKS.sort((a, b) => !!b.reading - !!a.reading).forEach((b, i) => {
  const el = document.createElement("div");
  el.className = "book";
  const cover = document.createElement("div");
  cover.className = "cover";
  const plain = document.createElement("div");
  plain.className = "plain";
  plain.style.background = COLORS[i % COLORS.length];
  plain.innerHTML = "<b></b><span></span>";
  plain.querySelector("b").textContent = b.title;
  plain.querySelector("span").textContent = b.author;
  cover.appendChild(plain);
  if (b.isbn) {
    const img = document.createElement("img");
    img.alt = b.title + " cover";
    img.loading = "lazy";
    img.src = "https://covers.openlibrary.org/b/isbn/" + b.isbn + "-L.jpg?default=false";
    img.onerror = () => img.remove();
    cover.appendChild(img);
  }
  el.appendChild(cover);
  if (b.reading) { const tag = document.createElement("div"); tag.className = "now"; tag.textContent = "Reading now"; el.appendChild(tag); }
  for (const [cls, text] of [["t", b.title], ["a", b.author], ["n", b.note]]) {
    if (!text) continue;
    const d = document.createElement("div"); d.className = cls; d.textContent = text; el.appendChild(d);
  }
  shelf.appendChild(el);
});
