import p5 from 'p5';
import { Board } from './Board.js';
import mineImgUrl from './assets/mine.png';

const CONFIG = {
  gridSize: 9,
  minesPerPlayer: 10,
  cellSize: 40,
  padding: 30,
  gap: 60,
  headerHeight: 90,
};

const STATE = {
  START: 'START',
  P1_READY: 'P1_READY',
  P1_SETUP: 'P1_SETUP',
  P2_READY: 'P2_READY',
  P2_SETUP: 'P2_SETUP',
  P1_PLAY: 'P1_PLAY',
  P2_PLAY: 'P2_PLAY',
  GAME_OVER: 'GAME_OVER',
};

new p5((p) => {
  let gameState = STATE.START;
  let statusMessage = 'Click "Start Game" to begin.';
  let boardP1, boardP2;
  let startRestartBtn, actionBtn, controls;
  let mineImg = null;

  function getLayout() {
    const availW = p.windowWidth - 40;
    const availH = p.windowHeight - 100;

    const maxCellW = Math.floor((availW - CONFIG.padding * 2 - CONFIG.gap) / (CONFIG.gridSize * 2));
    const maxCellH = Math.floor((availH - CONFIG.headerHeight - CONFIG.padding) / CONFIG.gridSize);
    const cellSize = Math.max(24, Math.min(maxCellW, maxCellH));

    const boardPx = CONFIG.gridSize * cellSize;
    const canvasW = CONFIG.padding * 2 + boardPx * 2 + CONFIG.gap;
    const canvasH = CONFIG.headerHeight + boardPx + CONFIG.padding;

    return { cellSize, boardPx, canvasW, canvasH };
  }

  p.setup = () => {
    p.loadImage(mineImgUrl, (img) => {
        mineImg = img;
    });

    const { cellSize, boardPx, canvasW, canvasH } = getLayout();

    const canvas = p.createCanvas(canvasW, canvasH);
    canvas.elt.oncontextmenu = () => false;

    const yOffset = CONFIG.headerHeight;
    boardP1 = new Board(
      CONFIG.gridSize,
      cellSize,
      CONFIG.padding,
      yOffset,
      "Player 1's Minefield"
    );
    boardP2 = new Board(
      CONFIG.gridSize,
      cellSize,
      CONFIG.padding + boardPx + CONFIG.gap,
      yOffset,
      "Player 2's Minefield"
    );

    // UI Controls centered under the canvas
    controls = p
      .createDiv()
      .style('width', `${canvasW}px`)
      .style('margin', '16px auto 0')
      .style('display', 'flex')
      .style('justify-content', 'center')
      .style('gap', '16px');

    const styleButton = (btn, bgColor) => {
      btn
        .style('font-size', '18px')
        .style('font-weight', '600')
        .style('padding', '12px 24px')
        .style('border', 'none')
        .style('border-radius', '6px')
        .style('background-color', bgColor)
        .style('color', '#ffffff')
        .style('cursor', 'pointer');
    };

    startRestartBtn = p.createButton('Start Game').parent(controls);
    styleButton(startRestartBtn, '#495057');
    startRestartBtn.mousePressed(startNewGame);

    actionBtn = p.createButton('').parent(controls).hide();
    styleButton(actionBtn, '#1976D2');
    actionBtn.mousePressed(handleActionClick);
  };

  function startNewGame() {
    boardP1.reset();
    boardP2.reset();
    startRestartBtn.html('Restart Game');
    setState(STATE.P1_READY);
  }

  function setState(nextState, customMessage = null) {
    gameState = nextState;
    actionBtn.hide();

    switch (gameState) {
      case STATE.P1_READY:
        statusMessage = 'Player 1: Prepare to place mines on Player 2’s board (Player 2, look away!)';
        actionBtn.html('Player 1 Ready').show();
        break;
      case STATE.P1_SETUP:
        statusMessage = `Player 1: Place ${CONFIG.minesPerPlayer} mines on Player 2’s board (${boardP2.mineCount}/${CONFIG.minesPerPlayer})`;
        actionBtn.html('Confirm Mines').show();
        updateConfirmButton();
        break;
      case STATE.P2_READY:
        statusMessage = 'Player 2: Prepare to place mines on Player 1’s board (Player 1, look away!)';
        actionBtn.html('Player 2 Ready').show();
        break;
      case STATE.P2_SETUP:
        statusMessage = `Player 2: Place ${CONFIG.minesPerPlayer} mines on Player 1’s board (${boardP1.mineCount}/${CONFIG.minesPerPlayer})`;
        actionBtn.html('Confirm & Start Match').show();
        updateConfirmButton();
        break;
      case STATE.P1_PLAY:
        statusMessage = 'Player 1’s Turn — Click your board (left) to reveal, right-click to flag.';
        break;
      case STATE.P2_PLAY:
        statusMessage = 'Player 2’s Turn — Click your board (right) to reveal, right-click to flag.';
        break;
      case STATE.GAME_OVER:
        statusMessage = customMessage;
        break;
    }
  }

  function updateConfirmButton() {
    const targetBoard = gameState === STATE.P1_SETUP ? boardP2 : boardP1;
    const ready = targetBoard.mineCount === CONFIG.minesPerPlayer;
    if (ready) {
      actionBtn.removeAttribute('disabled');
      actionBtn.style('opacity', '1').style('cursor', 'pointer');
    } else {
      actionBtn.attribute('disabled', '');
      actionBtn.style('opacity', '0.5').style('cursor', 'not-allowed');
    }
  }

  function handleActionClick() {
    if (gameState === STATE.P1_READY) {
      setState(STATE.P1_SETUP);
    } else if (gameState === STATE.P1_SETUP && boardP2.mineCount === CONFIG.minesPerPlayer) {
      setState(STATE.P2_READY);
    } else if (gameState === STATE.P2_READY) {
      setState(STATE.P2_SETUP);
    } else if (gameState === STATE.P2_SETUP && boardP1.mineCount === CONFIG.minesPerPlayer) {
      boardP1.calculateNeighbors();
      boardP2.calculateNeighbors();
      setState(STATE.P1_PLAY);
    }
  }

  p.windowResized = () => {
    const { cellSize, boardPx, canvasW, canvasH } = getLayout();
    p.resizeCanvas(canvasW, canvasH);

    boardP1.cellSize = cellSize;
    boardP1.offsetX = CONFIG.padding;

    boardP2.cellSize = cellSize;
    boardP2.offsetX = CONFIG.padding + boardPx + CONFIG.gap;

    if (controls) {
      controls.style('width', `${canvasW}px`);
    }
  };

  p.mousePressed = () => {
    const isLeftClick = p.mouseButton === p.LEFT || Boolean(p.mouseButton?.left);
    const isRightClick = p.mouseButton === p.RIGHT || Boolean(p.mouseButton?.right);

    // Setup Phase: Place mines on the OPPONENT'S board
    if (gameState === STATE.P1_SETUP && isLeftClick) {
      const cell = boardP2.getCellAt(p.mouseX, p.mouseY);
      if (cell) {
        boardP2.toggleMine(cell, CONFIG.minesPerPlayer);
        statusMessage = `Player 1: Place ${CONFIG.minesPerPlayer} mines on Player 2’s board (${boardP2.mineCount}/${CONFIG.minesPerPlayer})`;
        updateConfirmButton();
      }
      return;
    }

    if (gameState === STATE.P2_SETUP && isLeftClick) {
      const cell = boardP1.getCellAt(p.mouseX, p.mouseY);
      if (cell) {
        boardP1.toggleMine(cell, CONFIG.minesPerPlayer);
        statusMessage = `Player 2: Place ${CONFIG.minesPerPlayer} mines on Player 1’s board (${boardP1.mineCount}/${CONFIG.minesPerPlayer})`;
        updateConfirmButton();
      }
      return;
    }

    // Play Phase: Clear your OWN board
    if (gameState === STATE.P1_PLAY || gameState === STATE.P2_PLAY) {
      const isP1 = gameState === STATE.P1_PLAY;
      const activeBoard = isP1 ? boardP1 : boardP2;
      const cell = activeBoard.getCellAt(p.mouseX, p.mouseY);
      if (!cell) return;

      if (isRightClick) {
        activeBoard.toggleFlag(cell);
        return;
      }

      if (isLeftClick) {
        const result = activeBoard.reveal(cell);
        if (result === 'IGNORED') return;

        if (result === 'MINE') {
          const winner = isP1 ? 'Player 2' : 'Player 1';
          const loser = isP1 ? 'Player 1' : 'Player 2';
          setState(STATE.GAME_OVER, `BOOM! ${loser} hit a mine. ${winner} wins!`);
        } else if (activeBoard.isSolved()) {
          const winner = isP1 ? 'Player 1' : 'Player 2';
          setState(STATE.GAME_OVER, `${winner} cleared their entire minefield and wins!`);
        } else {
          setState(isP1 ? STATE.P2_PLAY : STATE.P1_PLAY);
        }
      }
    }
  };
  
  p.draw = () => {
    p.background('#f8f9fa');

    // Status Banner
    p.noStroke();
    p.fill('#212529');
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(16);
    p.textStyle(p.BOLD);
    p.text(statusMessage, p.width / 2, 32);

    // Visibility & Activity rules per state
    const p1Options = { showMines: false, isHidden: false, isActive: false };
    const p2Options = { showMines: false, isHidden: false, isActive: false };

    if ([STATE.START, STATE.P1_READY, STATE.P2_READY].includes(gameState)) {
      p1Options.isHidden = true;
      p2Options.isHidden = true;
    } else if (gameState === STATE.P1_SETUP) {
      p1Options.isHidden = true;
      p2Options.showMines = true;
      p2Options.isActive = true;
    } else if (gameState === STATE.P2_SETUP) {
      p1Options.showMines = true;
      p1Options.isActive = true;
      p2Options.isHidden = true;
    } else if (gameState === STATE.P1_PLAY) {
      p1Options.isActive = true;
    } else if (gameState === STATE.P2_PLAY) {
      p2Options.isActive = true;
    } else if (gameState === STATE.GAME_OVER) {
      p1Options.showMines = true;
      p2Options.showMines = true;
    }

    boardP1.draw(p, { ...p1Options, mineImg });
    boardP2.draw(p, { ...p2Options, mineImg });
  };
});