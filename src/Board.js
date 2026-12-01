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
    this.safeZone = null; // { r, c } representing the top-left corner of the 2x2 safe zone
    this.grid = Array.from({ length: this.gridSize }, (_, r) =>
      Array.from({ length: this.gridSize }, (_, c) => ({
        r,
        c,
        isMine: false,
        isSafe: false,
        isRevealed: false,
        mark: 'none', // 'none' | 'flag' | 'question'
        neighborMines: 0,
      }))
    );
  }

  get totalSize() {
    return this.gridSize * this.cellSize;
  }

  getCellAt(mx, my) {
    const col = Math.floor((mx - this.offsetX) / this.cellSize);
    const row = Math.floor((my - this.offsetY) / this.cellSize);
    if (col >= 0 && col < this.gridSize && row >= 0 && row < this.gridSize) {
      return this.grid[row][col];
    }
    return null;
  }

  // Clamps (r, c) so the 2x2 square stays completely inside the grid
  getClampedSafeAnchor(r, c) {
    return {
      r: Math.max(0, Math.min(r, this.gridSize - 2)),
      c: Math.max(0, Math.min(c, this.gridSize - 2)),
    };
  }

  setSafeZone(r, c) {
    const anchor = this.getClampedSafeAnchor(r, c);
    this.safeZone = anchor;

    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const inZone =
          row >= anchor.r &&
          row <= anchor.r + 1 &&
          col >= anchor.c &&
          col <= anchor.c + 1;
        this.grid[row][col].isSafe = inZone;
        if (inZone && this.grid[row][col].isMine) {
          this.grid[row][col].isMine = false;
          this.mineCount--;
        }
      }
    }
  }

  toggleMine(cell, maxMines) {
    if (cell.isSafe) return; // Prevent placing mines inside the 2x2 safe zone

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
              nr >= 0 &&
              nr < this.gridSize &&
              nc >= 0 &&
              nc < this.gridSize &&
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

  // Classic Minesweeper right-click cycle: none -> flag -> question -> none
  cycleMark(cell) {
    if (cell.isRevealed) return;
    if (cell.mark === 'none') cell.mark = 'flag';
    else if (cell.mark === 'flag') cell.mark = 'question';
    else cell.mark = 'none';
  }

  // Returns 'IGNORED', 'MINE', or 'SAFE'
  reveal(cell) {
    if (cell.isRevealed || cell.mark === 'flag') return 'IGNORED';

    cell.isRevealed = true;
    cell.mark = 'none';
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
              if (!neighbor.isRevealed && neighbor.mark !== 'flag' && !neighbor.isMine) {
                neighbor.isRevealed = true;
                neighbor.mark = 'none';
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

  draw(
    p,
    {
      showMines = false,
      isHidden = false,
      isActive = false,
      isPlacingSafeZone = false,
      isGameOver = false,
      faceKey = 'face_happy',
      assets = {},
    }
  ) {
    const centerX = this.offsetX + this.totalSize / 2;

    // Face icon + Board title
    const faceImg = assets[faceKey];
    const faceSize = 36;
    if (faceImg) {
      p.image(faceImg, centerX - faceSize / 2, this.offsetY - faceSize - 30, faceSize, faceSize);
    }

    p.noStroke();
    p.fill(isActive ? '#222' : '#888');
    p.textAlign(p.CENTER, p.BOTTOM);
    p.textSize(18);
    p.textStyle(p.BOLD);
    p.text(this.label, centerX, this.offsetY - 8);

    // Privacy shield
    if (isHidden) {
      p.fill('#2b2d42');
      p.stroke('#1a1b26');
      p.strokeWeight(2);
      p.rect(this.offsetX, this.offsetY, this.totalSize, this.totalSize, 4);

      p.noStroke();
      p.fill('#edf2f4');
      p.textAlign(p.CENTER, p.CENTER);
      p.textSize(20);
      p.text('HIDDEN', centerX, this.offsetY + this.totalSize / 2);
      return;
    }

    const hoveredCell = isActive ? this.getCellAt(p.mouseX, p.mouseY) : null;

    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const cell = this.grid[r][c];
        const x = this.offsetX + c * this.cellSize;
        const y = this.offsetY + r * this.cellSize;
        const sprite = this.getCellSprite(cell, {
          showMines,
          isGameOver,
          isHovered: !isPlacingSafeZone && !cell.isSafe && hoveredCell === cell,
          assets,
        });

        if (sprite) {
          p.image(sprite, x, y, this.cellSize, this.cellSize);
        } else {
          // Fallback while assets load
          p.stroke('#999');
          p.strokeWeight(1);
          p.fill(cell.isRevealed ? '#e9ecef' : '#adb5bd');
          p.rect(x, y, this.cellSize, this.cellSize);
        }
      }
    }

    // Highlight the confirmed 2x2 safe zone so both players can clearly see it
    if (this.safeZone) {
      const szX = this.offsetX + this.safeZone.c * this.cellSize;
      const szY = this.offsetY + this.safeZone.r * this.cellSize;
      const szSize = this.cellSize * 2;

      // Tint unrevealed safe-zone cells so they stand out clearly
      for (let dr = 0; dr <= 1; dr++) {
        for (let dc = 0; dc <= 1; dc++) {
          const cell = this.grid[this.safeZone.r + dr][this.safeZone.c + dc];
          if (!cell.isRevealed) {
            p.noStroke();
            p.fill(46, 204, 113, 85);
            p.rect(
              this.offsetX + cell.c * this.cellSize,
              this.offsetY + cell.r * this.cellSize,
              this.cellSize,
              this.cellSize
            );
          }
        }
      }

      // Draw crisp green outline around the 2x2 safe zone
      p.noFill();
      p.stroke('#2ecc71');
      p.strokeWeight(3);
      p.rect(szX + 1.5, szY + 1.5, szSize - 3, szSize - 3);
    }

    // Preview 2x2 safe zone placement under cursor
    if (isPlacingSafeZone && hoveredCell) {
      const preview = this.getClampedSafeAnchor(hoveredCell.r, hoveredCell.c);
      const px = this.offsetX + preview.c * this.cellSize;
      const py = this.offsetY + preview.r * this.cellSize;
      const pSize = this.cellSize * 2;

      p.fill(46, 204, 113, 70);
      p.stroke('#27ae60');
      p.strokeWeight(2);
      p.rect(px + 1, py + 1, pSize - 2, pSize - 2);
    }

    // Active border vs. inactive dim overlay
    if (isActive) {
      p.noFill();
      p.stroke('#1976D2');
      p.strokeWeight(4);
      p.rect(this.offsetX - 2, this.offsetY - 2, this.totalSize + 4, this.totalSize + 4);
    } else if (!isGameOver) {
      p.noStroke();
      p.fill(255, 255, 255, 90);
      p.rect(this.offsetX, this.offsetY, this.totalSize, this.totalSize);
    }
  }

  getCellSprite(cell, { showMines, isGameOver, isHovered, assets }) {
    if (cell.isRevealed) {
      if (cell.isMine) return assets.exploded;
      if (cell.neighborMines > 0) return assets[`num_${cell.neighborMines}`];
      return assets.open;
    }

    // Unrevealed cell during Game Over
    if (isGameOver) {
      if (cell.mark === 'flag' && !cell.isMine) return assets.wrong;
      if (cell.mark === 'flag' && cell.isMine) return assets.flag;
      if (cell.isMine) return assets.mine;
      return assets.hidden;
    }

    // Unrevealed cell during Setup (showMines = true) or Play
    if (showMines && cell.isMine) return assets.mine;
    if (cell.mark === 'flag') return assets.flag;
    if (cell.mark === 'question') return assets.question;
    if (isHovered) return assets.hover;
    return assets.hidden;
  }
}
