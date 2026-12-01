const NUMBER_COLORS = [
  '', '#1976D2', '#388E3C', '#D32F2F', '#7B1FA2',
  '#FF8F00', '#0097A7', '#424242', '#757575'
];

export class Board {
  constructor(gridSize, cellSize, offsetX, offsetY, label) {
    this.gridSize = gridSize;
    this.cellSize = cellSize;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.label = label;
    this.reset();
  }

  reset() {
    this.mineCount = 0;
    this.grid = Array.from({ length: this.gridSize }, (_, r) =>
      Array.from({ length: this.gridSize }, (_, c) => ({
        r,
        c,
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        neighborMines: 0,
      }))
    );
  }

  get totalSize() {
    return this.gridSize * this.cellSize;
  }

  // Convert canvas mouse coordinates to grid (col, row), or null if outside
  getCellAt(mx, my) {
    const col = Math.floor((mx - this.offsetX) / this.cellSize);
    const row = Math.floor((my - this.offsetY) / this.cellSize);
    if (col >= 0 && col < this.gridSize && row >= 0 && row < this.gridSize) {
        console.log(`${row}, ${col}`)
      return this.grid[row][col];
    }
    return null;
  }

  toggleMine(cell, maxMines) {
    if (cell.isMine) {
      cell.isMine = false;
      this.mineCount--;
    } else if (this.mineCount < maxMines) {
      cell.isMine = true;
      this.mineCount++;
    }
  }

  calculateNeighbors() {
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        if (this.grid[r][c].isMine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (
              nr >= 0 && nr < this.gridSize &&
              nc >= 0 && nc < this.gridSize &&
              this.grid[nr][nc].isMine
            ) {
              count++;
            }
          }
        }
        this.grid[r][c].neighborMines = count;
      }
    }
  }

  toggleFlag(cell) {
    if (!cell.isRevealed) {
      cell.isFlagged = !cell.isFlagged;
    }
  }

  // Returns 'IGNORED', 'MINE', or 'SAFE'
  reveal(cell) {
    if (cell.isRevealed || cell.isFlagged) return 'IGNORED';

    cell.isRevealed = true;
    if (cell.isMine) return 'MINE';

    // Flood-fill empty regions
    if (cell.neighborMines === 0) {
      const queue = [cell];
      while (queue.length > 0) {
        const curr = queue.shift();
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = curr.r + dr;
            const nc = curr.c + dc;
            if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize) {
              const neighbor = this.grid[nr][nc];
              if (!neighbor.isRevealed && !neighbor.isFlagged && !neighbor.isMine) {
                neighbor.isRevealed = true;
                if (neighbor.neighborMines === 0) {
                  queue.push(neighbor);
                }
              }
            }
          }
        }
      }
    }

    return 'SAFE';
  }

  isSolved() {
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const cell = this.grid[r][c];
        if (!cell.isMine && !cell.isRevealed) return false;
      }
    }
    return true;
  }

  draw(p, { showMines = false, isHidden = false, isActive = false, mineImg = null }) {
    // Board title
    p.noStroke();
    p.fill(isActive ? '#222' : '#888');
    p.textAlign(p.CENTER, p.BOTTOM);
    p.textSize(18);
    p.textStyle(p.BOLD);
    p.text(this.label, this.offsetX + this.totalSize / 2, this.offsetY - 10);

    // Covered state (privacy shield)
    if (isHidden) {
      p.fill('#2b2d42');
      p.stroke('#1a1b26');
      p.strokeWeight(2);
      p.rect(this.offsetX, this.offsetY, this.totalSize, this.totalSize, 4);

      p.noStroke();
      p.fill('#edf2f4');
      p.textAlign(p.CENTER, p.CENTER);
      p.textSize(20);
      p.text('HIDDEN', this.offsetX + this.totalSize / 2, this.offsetY + this.totalSize / 2);
      return;
    }

    // Draw cells
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(this.cellSize * 0.5);

    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const cell = this.grid[r][c];
        const x = this.offsetX + c * this.cellSize;
        const y = this.offsetY + r * this.cellSize;

        p.stroke('#999');
        p.strokeWeight(1);

        if (cell.isRevealed) {
          p.fill(cell.isMine ? '#ef476f' : '#e9ecef');
          p.rect(x, y, this.cellSize, this.cellSize);

          if (cell.isMine) {
            this.drawMine(p, x, y, mineImg);
          } else if (cell.neighborMines > 0) {
            p.noStroke();
            p.fill(NUMBER_COLORS[cell.neighborMines]);
            p.text(cell.neighborMines, x + this.cellSize / 2, y + this.cellSize / 2 + 1);
          }
        } else {
          p.fill('#adb5bd');
          p.rect(x, y, this.cellSize, this.cellSize);

          if (showMines && cell.isMine) {
            this.drawMine(p, x, y, mineImg);
          } else if (cell.isFlagged) {
            p.noStroke();
            p.fill('#d90429');
            p.text('⚑', x + this.cellSize / 2, y + this.cellSize / 2 + 1);
          }
        }
      }
    }

    // Visual cue for active vs. inactive board
    if (isActive) {
      p.noFill();
      p.stroke('#1976D2');
      p.strokeWeight(4);
      p.rect(this.offsetX - 2, this.offsetY - 2, this.totalSize + 4, this.totalSize + 4);
    } else {
      p.noStroke();
      p.fill(255, 255, 255, 90);
      p.rect(this.offsetX, this.offsetY, this.totalSize, this.totalSize);
    }
  }

  drawMine(p, x, y, mineImg) {
    if (mineImg) {
      const pad = this.cellSize * 0.15;
      p.image(mineImg, x + pad, y + pad, this.cellSize - pad * 2, this.cellSize - pad * 2);
    } else {
      p.noStroke();
      p.fill('#212529');
      p.circle(x + this.cellSize / 2, y + this.cellSize / 2, this.cellSize * 0.45);
    }
  }
}