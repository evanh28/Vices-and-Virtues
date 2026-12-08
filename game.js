
// ========================================
// VICES & VIRTUES — UTOPIA
// ========================================

// HTML ELEMENTS

const boardElement = document.getElementById('board');
const turnDisplay = document.getElementById('turnDisplay');
const messageElement = document.getElementById('message');

const capturedVicesElement =
    document.getElementById('capturedVices');

const capturedVirtuesElement =
    document.getElementById('capturedVirtues');

const undoMoveButton =
    document.getElementById('undoMove');

const undoTurnButton =
    document.getElementById('undoTurn');

const endTurnButton =
    document.getElementById('endTurn');

const victoryOverlay =
    document.getElementById('victoryOverlay');

const victoryTitle =
    document.getElementById('victoryTitle');

const victoryDescription =
    document.getElementById('victoryDescription');

const mercyOverlay =
    document.getElementById('mercyOverlay');

const mercyChoices =
    document.getElementById('mercyChoices');

// PIECES

const vices = [
    'Greed',
    'Wrath',
    'Gluttony',
    'Lust',
    'Treachery',
    'Complacency',
    'Fraud',
    'Violence',
    'Heresy'
];

const virtues = [
    'Patience',
    'Hope',
    'Steadfastness',
    'Obedience',
    'Faith',
    'Humility',
    'Mercy',
    'Charity',
    'Discretion'
];

const ROWS = 6;
const COLS = 9;

// GAME STATE

let board;
let currentTurn;
let selected;

let capturedVices;
let capturedVirtues;

let moveHistory;
let turnStart;

let winner;
let pendingMercy;

// CREATE STARTING BOARD

function newBoard() {
    const next = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(null)
    );

    for (let col = 0; col < COLS; col++) {
        next[0][col] = {
            name: vices[col],
            side: 'vice'
        };

        next[5][col] = {
            name: virtues[col],
            side: 'virtue'
        };
    }

    return next;
}

// SAVE STATE

function saveState() {
    return {
        board: board.map(row =>
            row.map(piece =>
                piece ? {...piece} : null
            )
        ),

        capturedVices: [...capturedVices],
        capturedVirtues: [...capturedVirtues],

        pendingMercy: pendingMercy
            ? {...pendingMercy}
            : null,

        winner: winner
    };
}

// RESTORE STATE

function restoreState(state) {
    board = state.board.map(row =>
        row.map(piece =>
            piece ? {...piece} : null
        )
    );

    capturedVices = [...state.capturedVices];
    capturedVirtues = [...state.capturedVirtues];

    pendingMercy = state.pendingMercy
        ? {...state.pendingMercy}
        : null;

    winner = state.winner;
    selected = null;
}

// RESET GAME

function resetGame() {
    board = newBoard();

    currentTurn = 'vice';
    selected = null;

    capturedVices = [];
    capturedVirtues = [];

    moveHistory = [];
    winner = null;
    pendingMercy = null;

    turnStart = saveState();

    setMessage(
        'Vices move first. Select a piece to begin.'
    );

    drawBoard();
}

// IMAGE PATHS

function getPieceImage(name) {
    return 'assets/' + name.toLowerCase() + '.png';
}

// MESSAGES

function setMessage(text) {
    messageElement.textContent = text;
}

// CREATE CHARACTER IMAGE

function makeImage(name, className) {
    const image = document.createElement('img');

    image.src = getPieceImage(name);
    image.alt = name;
    image.title = name;
    image.className = className;
    image.draggable = false;

    return image;
}

// DRAW BOARD

function drawBoard() {
    boardElement.innerHTML = '';

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {

            const square = document.createElement('div');

            square.className =
                'square ' +
                ((row + col) % 2 === 0
                    ? 'light'
                    : 'dark');

            if (
                selected &&
                selected.row === row &&
                selected.col === col
            ) {
                square.classList.add('selected');
            }

            square.addEventListener('click', () => {
                handleSquareClick(row, col);
            });

            const piece = board[row][col];

            if (piece) {
                const holder =
                    document.createElement('div');

                holder.className =
                    'piece ' + piece.side;

                holder.appendChild(
                    makeImage(piece.name, 'piece-image')
                );

                square.appendChild(holder);
            }

            boardElement.appendChild(square);
        }
    }

    updateDisplays();
}

// HANDLE CLICKS

function handleSquareClick(row, col) {
    if (winner || pendingMercy) {
        return;
    }

    const clickedPiece = board[row][col];

    // Select piece.
    if (!selected) {
        if (
            clickedPiece &&
            clickedPiece.side === currentTurn
        ) {
            selected = { row, col };

            setMessage(
                clickedPiece.name + ' selected.'
            );

            drawBoard();
        }

        return;
    }

    // Deselect.
    if (
        selected.row === row &&
        selected.col === col
    ) {
        selected = null;
        setMessage('Selection cleared.');
        drawBoard();
        return;
    }

    // Select another friendly piece.
    if (
        clickedPiece &&
        clickedPiece.side === currentTurn
    ) {
        selected = { row, col };

        setMessage(
            clickedPiece.name + ' selected.'
        );

        drawBoard();
        return;
    }

    // Move.
    movePiece(
        selected.row,
        selected.col,
        row,
        col
    );
}

// MOVE AND CAPTURE

function movePiece(fromRow, fromCol, toRow, toCol) {
    if (winner || pendingMercy) {
        return;
    }

    const movingPiece = board[fromRow][fromCol];
    const targetPiece = board[toRow][toCol];

    if (
        !movingPiece ||
        movingPiece.side !== currentTurn
    ) {
        return;
    }

    // No friendly captures.
    if (
        targetPiece &&
        targetPiece.side === currentTurn
    ) {
        return;
    }

    // Save state before moving.
    moveHistory.push(saveState());

    // Capture enemy.
    if (targetPiece) {
        if (targetPiece.side === 'vice') {
            capturedVices.push(targetPiece.name);
        } else {
            capturedVirtues.push(targetPiece.name);
        }
    }

    // Move piece.
    board[toRow][toCol] = movingPiece;
    board[fromRow][fromCol] = null;

    selected = null;

    if (targetPiece) {
        setMessage(
            movingPiece.name +
            ' captured ' +
            targetPiece.name + '!'
        );
    } else {
        setMessage(
            movingPiece.name + ' moved.'
        );
    }

    checkVictory();

    // Mercy's restoration ability.
    if (
        !winner &&
        movingPiece.name === 'Mercy' &&
        movingPiece.side === 'virtue' &&
        toRow === 0 &&
        capturedVirtues.length > 0
    ) {
        pendingMercy = {
            row: toRow,
            col: toCol
        };
    }

    drawBoard();
}

// CHECK VICTORY

function checkVictory() {

    // Virtues capture all nine Vices.
    if (capturedVices.length === vices.length) {
        winner = 'virtue';
        return;
    }

    // Vices capture Faith, Hope, and Charity.
    const required = [
        'Faith',
        'Hope',
        'Charity'
    ];

    if (
        required.every(name =>
            capturedVirtues.includes(name)
        )
    ) {
        winner = 'vice';
    }
}

// MERCY RESTORATION

function resolveMercy(name) {
    if (!pendingMercy || winner) {
        return;
    }

    if (name !== null) {

        const index =
            capturedVirtues.indexOf(name);

        if (index < 0) {
            return;
        }

        // Replace Mercy with restored Virtue.
        board[pendingMercy.row][pendingMercy.col] = {
            name: name,
            side: 'virtue'
        };

        // Remove restored piece from captures.
        capturedVirtues.splice(index, 1);

        setMessage(
            'Mercy restored ' +
            name +
            ' to the board!'
        );

    } else {
        setMessage(
            'Mercy remains on the board.'
        );
    }

    pendingMercy = null;

    checkVictory();
    drawBoard();
}

// UNDO LAST MOVE

function undoMove() {
    if (
        winner ||
        pendingMercy ||
        moveHistory.length === 0
    ) {
        return;
    }

    restoreState(moveHistory.pop());

    setMessage('Last move undone.');

    drawBoard();
}

// UNDO CURRENT TURN

function undoTurn() {
    if (
        winner ||
        pendingMercy ||
        moveHistory.length === 0
    ) {
        return;
    }

    restoreState(turnStart);
    moveHistory = [];

    setMessage('Current turn reset.');

    drawBoard();
}

// END TURN

function endTurn() {
    if (winner || pendingMercy) {
        return;
    }

    selected = null;
    moveHistory = [];

    currentTurn =
        currentTurn === 'virtue'
            ? 'vice'
            : 'virtue';

    turnStart = saveState();

    setMessage(
        (currentTurn === 'virtue'
            ? 'Virtues'
            : 'Vices') +
        "' turn. Select a piece."
    );

    drawBoard();
}

// CAPTURED PIECES

function drawCapturedPieces(names, container) {
    container.innerHTML = '';

    for (const name of names) {
        const holder =
            document.createElement('div');

        holder.className = 'captured-piece';

        holder.appendChild(
            makeImage(name, 'captured-image')
        );

        container.appendChild(holder);
    }
}

// UPDATE DISPLAY

function updateDisplays() {

    if (winner) {
        turnDisplay.textContent = 'Game Over';
    } else {
        turnDisplay.textContent =
            currentTurn === 'virtue'
                ? "Virtues' Turn"
                : "Vices' Turn";
    }

    drawCapturedPieces(
        capturedVices,
        capturedVicesElement
    );

    drawCapturedPieces(
        capturedVirtues,
        capturedVirtuesElement
    );

    undoMoveButton.disabled =
        !!winner ||
        !!pendingMercy ||
        moveHistory.length === 0;

    undoTurnButton.disabled =
        !!winner ||
        !!pendingMercy ||
        moveHistory.length === 0;

    endTurnButton.disabled =
        !!winner || !!pendingMercy;

    // Victory screen.
    victoryOverlay.hidden = !winner;

    if (winner === 'virtue') {
        victoryTitle.textContent =
            'THE VIRTUES ARE VICTORIOUS';

        victoryDescription.textContent =
            'All nine Vices have been defeated. ' +
            'Virtue has triumphed over corruption.';
    }

    else if (winner === 'vice') {
        victoryTitle.textContent =
            'THE VICES ARE VICTORIOUS';

        victoryDescription.textContent =
            'Faith, Hope, and Charity have fallen. ' +
            'The Vices have conquered the Virtues.';
    }

    // Mercy screen.
    mercyOverlay.hidden = !pendingMercy;
    mercyChoices.innerHTML = '';

    if (pendingMercy) {

        for (const name of capturedVirtues) {

            const button =
                document.createElement('button');

            button.type = 'button';
            button.className = 'mercy-choice';

            button.appendChild(
                makeImage(
                    name,
                    'mercy-choice-image'
                )
            );

            const label =
                document.createElement('span');

            label.textContent = name;

            button.appendChild(label);

            button.addEventListener('click', () => {
                resolveMercy(name);
            });

            mercyChoices.appendChild(button);
        }
    }
}

// BUTTON EVENTS

undoMoveButton.addEventListener(
    'click',
    undoMove
);

undoTurnButton.addEventListener(
    'click',
    undoTurn
);

endTurnButton.addEventListener(
    'click',
    endTurn
);

document.getElementById('keepMercy')
    .addEventListener('click', () => {
        resolveMercy(null);
    });

document.getElementById('restartGame')
    .addEventListener('click', resetGame);

// SPACE BAR

document.addEventListener('keydown', event => {

    if (
        event.code !== 'Space' ||
        event.repeat
    ) {
        return;
    }

    const activeTag =
        document.activeElement?.tagName;

    if (
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT'
    ) {
        return;
    }

    event.preventDefault();

    if (winner) {
        resetGame();
    }

    else if (!pendingMercy) {
        endTurn();
    }
});

// START GAME

resetGame();

// Rulebook button
document.getElementById('rulebookButton')
    .addEventListener('click', () => {
        window.open('rulebook.pdf', '_blank', 'noopener');
    });
