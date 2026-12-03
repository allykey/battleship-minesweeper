# Project 5: Battleship Minesweeper
Battleship-minesweeper or minesweeper-battleship? 🤔<br>
Uses: p5.js, Vite (local dev server), Docker<br>
Only need git and Docker to run this project<br>

## Setup
1. Clone repo and cd to project folder
2. Run ```docker compose up --build```
3. View sketch at http://localhost:5173/

## Normal workflow
```docker compose up``` should suffice to start server. Use Ctrl + C to stop it.

## Project structure
* src/main.js - main p5.js sketch (uses instance mode, so call p5.js methods using `p.method()`)
* src/Board.js - controls minesweeper boards
* index.html - main html file
* package.json - project dependencies
* Dockerfile and compose.yaml - configure Docker env