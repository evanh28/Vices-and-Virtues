
"use strict";

/* ========================================
   VICES & VIRTUES — GAME LOGIC
   ======================================== */

const $ = id => document.getElementById(id);

const vices = [
    "Greed",
    "Wrath",
    "Gluttony",
    "Lust",
    "Treachery",
    "Complacency",
    "Fraud",
    "Violence",
    "Heresy"
];

const virtues = [
    "Patience",
    "Hope",
    "Steadfastness",
    "Obedience",
    "Faith",
    "Humility",
    "Mercy",
    "Charity",
    "Discretion"
];

const ROWS = 6;
const COLS = 9;

let board;
let currentTurn;
let selected;

let capturedVices;
let capturedVirtues;

let moveHistory;
let turnStart;

let winner;
let pendingMercy;

/* CREATE BOARD */

function newBoard() {

    const next = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(null)
    );

    for (let col = 0; col < COLS; col++) {

        next[0][col] = {
            name: vices[col],
            side: "vice"
        };

        next[5][col] = {
            name: virtues[col],
            side: "virtue"
        };
    }

    return next;
}

/* SAVE GAME STATE */

function saveState() {

    return {
        board: board.map(row =>
            row.map(piece =>
                piece ? { ...piece } : null
            )
        ),

        capturedVices: [...capturedVices],
        capturedVirtues: [...capturedVirtues],

        winner: winner,

        pendingMercy: pendingMercy
            ? { ...pendingMercy }
            : null
    };
}

/* RESTORE GAME STATE */

function restoreState(state) {

    board = state.board.map(row =>
        row.map(piece =>
            piece ? { ...piece } : null
        )
    );

    capturedVices = [...state.capturedVices];
    capturedVirtues = [...state.capturedVirtues];

    winner = state.winner;

    pendingMercy = state.pendingMercy
        ? { ...state.pendingMercy }
        : null;

    selected = null;
}

/* MESSAGE */

function setMessage(text) {
    $("message").textContent = text;
}

/* CHARACTER IMAGES */

function portrait(name, className) {

    const image = document.createElement("img");

    image.className = className;

    image.src =
        "assets/" + name.toLowerCase() + ".png";

    image.alt = name;
    image.title = name;

    image.draggable = false;

    return image;
}

/* RESET GAME */

function resetGame() {

    board = newBoard();

    currentTurn = "vice";

    selected = null;

    capturedVices = [];
    capturedVirtues = [];

    moveHistory = [];

    winner = null;
    pendingMercy = null;

    turnStart = saveState();

    setMessage(
        "Vices move first. Select a piece to begin."
    );

    drawBoard();
}

/* DRAW BOARD */

function drawBoard() {

    const boardElement = $("board");

    boardElement.replaceChildren();

    for (let row = 0; row < ROWS; row++) {

        for (let col = 0; col < COLS; col++) {

            const square = document.createElement("div");

            square.className = "square";

            if (
                selected &&
                selected.row === row &&
                selected.col === col
            ) {
                square.classList.add("selected");
            }

            const piece = board[row][col];

            square.addEventListener(
                "click",
                event => {
                    handleSquareClick(
                        row,
                        col,
                        event.shiftKey
                    );
                }
            );

            if (piece) {

                const holder =
                    document.createElement("div");

                holder.className =
                    "piece " + piece.side;

                holder.appendChild(
                    portrait(piece.name, "piece-image")
                );

                square.appendChild(holder);
            }

            boardElement.appendChild(square);
        }
    }

    updateDisplays();
}

/* CLICK A SQUARE */

function handleSquareClick(
    row,
    col,
    shiftHeld = false
) {

    if (winner || pendingMercy) {
        return;
    }

    const clickedPiece = board[row][col];

    /* SELECT PIECE */

    if (!selected) {

        if (
            clickedPiece &&
            clickedPiece.side === currentTurn
        ) {

            selected = { row, col };

            setMessage(
                clickedPiece.name + " selected."
            );

            drawBoard();
        }

        return;
    }

    /* DESELECT PIECE */

    if (
        selected.row === row &&
        selected.col === col
    ) {

        selected = null;

        setMessage("Selection cleared.");

        drawBoard();

        return;
    }

    /* SWITCH FRIENDLY SELECTION */

    if (
        clickedPiece &&
        clickedPiece.side === currentTurn &&
        !shiftHeld
    ) {

        selected = { row, col };

        setMessage(
            clickedPiece.name + " selected."
        );

        drawBoard();

        return;
    }

    /* MOVE OR CAPTURE */

    movePiece(
        selected.row,
        selected.col,
        row,
        col
    );
}

/* MOVE PIECE */

function movePiece(
    fromRow,
    fromCol,
    toRow,
    toCol
) {

    if (winner || pendingMercy) {
        return;
    }

    const movingPiece =
        board[fromRow][fromCol];

    const targetPiece =
        board[toRow][toCol];

    if (
        !movingPiece ||
        movingPiece.side !== currentTurn
    ) {
        return;
    }

    moveHistory.push(saveState());

    /* CAPTURE */

    if (targetPiece) {

        if (targetPiece.side === "vice") {

            capturedVices.push(
                targetPiece.name
            );

        } else {

            capturedVirtues.push(
                targetPiece.name
            );
        }
    }

    board[toRow][toCol] = movingPiece;

    board[fromRow][fromCol] = null;

    selected = null;

    if (targetPiece) {

        setMessage(
            movingPiece.name +
            " captured " +
            targetPiece.name +
            "!"
        );

    } else {

        setMessage(
            movingPiece.name + " moved."
        );
    }

    checkVictory();

    /* MERCY RESTORATION */

    if (
        !winner &&
        movingPiece.name === "Mercy" &&
        movingPiece.side === "virtue" &&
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

/* CHECK VICTORY */

function checkVictory() {

    if (
        capturedVices.length === vices.length
    ) {

        winner = "virtue";

        return;
    }

    if (
        ["Faith", "Hope", "Charity"].every(
            name => capturedVirtues.includes(name)
        )
    ) {

        winner = "vice";
    }
}

/* MERCY RESTORATION */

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

        board[pendingMercy.row][pendingMercy.col] = {
            name: name,
            side: "virtue"
        };

        capturedVirtues.splice(index, 1);

        setMessage(
            "Mercy restored " +
            name +
            " to the board!"
        );

    } else {

        setMessage(
            "Mercy remains on the board."
        );
    }

    pendingMercy = null;

    checkVictory();

    drawBoard();
}

/* UNDO LAST MOVE */

function undoMove() {

    if (
        winner ||
        pendingMercy ||
        moveHistory.length === 0
    ) {
        return;
    }

    restoreState(moveHistory.pop());

    setMessage("Last move undone.");

    drawBoard();
}

/* UNDO CURRENT TURN */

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

    setMessage("Current turn reset.");

    drawBoard();
}

/* END TURN */

function endTurn() {

    if (winner || pendingMercy) {
        return;
    }

    selected = null;

    moveHistory = [];

    currentTurn =
        currentTurn === "virtue"
            ? "vice"
            : "virtue";

    turnStart = saveState();

    setMessage(
        (currentTurn === "virtue"
            ? "Virtues"
            : "Vices") +
        "' turn. Select a piece."
    );

    drawBoard();
}

/* CAPTURED PIECES DISPLAY */

function updateCaptured(id, names) {

    const element = $(id);

    element.replaceChildren();

    for (const name of names) {

        const holder =
            document.createElement("div");

        holder.className = "captured-piece";

        holder.appendChild(
            portrait(name, "captured-image")
        );

        element.appendChild(holder);
    }
}

/* UPDATE DISPLAYS */

function updateDisplays() {

    $("turnDisplay").textContent =
        currentTurn === "virtue"
            ? "Virtues' Turn"
            : "Vices' Turn";

    updateCaptured(
        "capturedVices",
        capturedVices
    );

    updateCaptured(
        "capturedVirtues",
        capturedVirtues
    );

    const cannotUndo =
        !!winner ||
        !!pendingMercy ||
        moveHistory.length === 0;

    $("undoMove").disabled = cannotUndo;

    $("undoTurn").disabled = cannotUndo;

    $("endTurn").disabled =
        !!winner || !!pendingMercy;

    $("mercyOverlay").hidden =
        !pendingMercy;

    $("victoryOverlay").hidden =
        !winner;

    /* MERCY OPTIONS */

    if (pendingMercy) {

        const choices = $("mercyChoices");

        choices.replaceChildren();

        const uniqueNames =
            [...new Set(capturedVirtues)];

        for (const name of uniqueNames) {

            const button =
                document.createElement("button");

            button.className = "mercy-choice";

            button.appendChild(
                portrait(
                    name,
                    "mercy-choice-image"
                )
            );

            button.append(name);

            button.addEventListener(
                "click",
                () => resolveMercy(name)
            );

            choices.appendChild(button);
        }
    }

    /* VICTORY MESSAGE */

    if (winner) {

        $("victoryTitle").textContent =
            winner === "virtue"
                ? "Virtues Win!"
                : "Vices Win!";
    }
}

/* BUTTON EVENTS */

$("undoMove").addEventListener(
    "click",
    undoMove
);

$("undoTurn").addEventListener(
    "click",
    undoTurn
);

$("endTurn").addEventListener(
    "click",
    endTurn
);

$("keepMercy").addEventListener(
    "click",
    () => resolveMercy(null)
);

$("restartGame").addEventListener(
    "click",
    resetGame
);

/* RULEBOOK BUTTON */

$("rulebookButton").addEventListener(
    "click",
    () => {
        window.open(
            "rulebook.pdf",
            "_blank",
            "noopener"
        );
    }
);

/* SPACEBAR */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.code !== "Space" ||
            event.repeat
        ) {
            return;
        }

        if (
            ["INPUT", "TEXTAREA", "BUTTON"].includes(
                document.activeElement.tagName
            )
        ) {
            return;
        }

        event.preventDefault();

        if (winner) {

            resetGame();

        } else {

            endTurn();
        }
    }
);

/* START GAME */

resetGame();
