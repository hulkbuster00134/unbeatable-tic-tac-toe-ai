# ♟️ Tic Tac Toe — AI vs Human

A fully-featured, portfolio-grade Tic Tac Toe game built with **vanilla HTML, CSS, and JavaScript** — no frameworks, no libraries, no build tools.

---

## 🎮 Live Features

| Feature | Details |
|---|---|
| 🤖 Unbeatable AI | Minimax algorithm with alpha-beta pruning |
| 🎯 3 Difficulty modes | Easy (random) · Medium (70% smart) · Hard (unbeatable) |
| 🎲 First-move control | Random / Player first / AI first |
| ♟️ Symbol choice | Play as X or O |
| 🔊 Sound effects | Web Audio API — zero external files |
| 💾 Persistent scores | localStorage — survives page refresh |
| 📊 Stats & streaks | Win rate, best streak, current streak |
| 📜 Rich game history | Result + difficulty + moves played + date/time |
| 🌙☀️ Theme switcher | Dark mode and Light mode |
| ⌨️ Keyboard support | Keys 1–9 to place moves |
| 👁️ Move preview | Faint X/O appears on cell hover |
| ⏳ AI thinking spinner | Animated spinner overlay during AI turn |
| 🟢 Win line animation | SVG line draws through the winning cells |
| 📱 Responsive | Works on mobile screens |

---

## 🧠 How the AI Works

The AI uses the **Minimax algorithm** — it simulates every possible future game state and picks the move that leads to the best outcome.

```
AI thinks:
  If I play here →
    Human responds here →
      I respond here →
        Human responds here →
          Result = Win / Lose / Draw
```

**Alpha-beta pruning** is applied to skip branches that can't affect the final decision, making the search faster.

On Hard mode, the AI is theoretically unbeatable — the best a human can achieve is a draw.

---

## 📁 Project Structure

```
tictactoe/
├── index.html   — markup and layout
├── style.css    — theming, animations, responsive design
└── script.js    — game logic, AI, sound, storage
```

---

## 🚀 How to Run

Just open `index.html` in any modern browser. No server or build step needed.

---

## 🛠️ Tech Used

- **Vanilla JavaScript** — game logic, Minimax AI, DOM manipulation
- **Web Audio API** — sound effects with zero external files
- **CSS custom properties** — full dark/light theming
- **localStorage** — persistent scores and history
- **SVG** — animated winning line

---

## 📈 What I Learned

- Implementing a recursive AI algorithm (Minimax + alpha-beta pruning)
- Managing async state safely to prevent race conditions (double-move bug fix)
- Using the Web Audio API to generate sound programmatically
- Building a full theme system with CSS variables
- localStorage for cross-session persistence

---

*Built as a portfolio project — 2nd year CS student.*
