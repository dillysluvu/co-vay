// Piece codes: 0 empty; +1..+6 White (P,N,B,R,Q,K); -1..-6 Black
const PAWN: i8 = 1;
const KNIGHT: i8 = 2;
const BISHOP: i8 = 3;
const ROOK: i8 = 4;
const QUEEN: i8 = 5;
const KING: i8 = 6;

const VAL: [i32; 7] = [0, 100, 320, 330, 500, 900, 20_000];

const PAWN_PST: [i32; 64] = [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST: [i32; 64] = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST: [i32; 64] = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST: [i32; 64] = [
    0, 0, 0, 0, 0, 0, 0, 0,
    10, 20, 20, 20, 20, 20, 20, 10,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
];

const KING_PST: [i32; 64] = [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
];

// Castling mask bits: 1=WK, 2=WQ, 4=BK, 8=BQ
const CASTLE_MASK: [u8; 64] = {
    let mut m = [15u8; 64];
    m[0] = 15 & !8;  // a8
    m[4] = 15 & !12; // e8
    m[7] = 15 & !4;  // h8
    m[56] = 15 & !2; // a1
    m[60] = 15 & !3; // e1
    m[63] = 15 & !1; // h1
    m
};

#[derive(Copy, Clone, Default)]
struct Move {
    from: u8,
    to: u8,
    promo: u8, // 0 none, 2 N, 3 B, 4 R, 5 Q
    flags: u8, // 1 ep, 2 castle
    score: i32,
}

#[derive(Copy, Clone)]
struct Undo {
    captured: i8,
    castling: u8,
    ep: i8,
}

struct Pos {
    board: [i8; 64],
    side: i8,
    castling: u8,
    ep: i8,
}

#[inline]
fn next_rand(state: &mut u32) -> u32 {
    let mut x = *state;
    if x == 0 {
        x = 0x9e37_79b9;
    }
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *state = x;
    x
}

#[inline]
fn in_bounds(r: i32, c: i32) -> bool {
    (0..8).contains(&r) && (0..8).contains(&c)
}

#[inline]
fn sq(r: i32, c: i32) -> usize {
    (r * 8 + c) as usize
}

impl Pos {
    fn is_attacked(&self, target: usize, by_side: i8) -> bool {
        let tr = (target / 8) as i32;
        let tc = (target % 8) as i32;

        // Pawns
        let pawn_row = if by_side > 0 { tr + 1 } else { tr - 1 };
        if (0..8).contains(&pawn_row) {
            for dc in [-1, 1] {
                let pc = tc + dc;
                if (0..8).contains(&pc) && self.board[sq(pawn_row, pc)] == PAWN * by_side {
                    return true;
                }
            }
        }

        // Knights
        const KN: [(i32, i32); 8] = [
            (-2, -1), (-2, 1), (-1, -2), (-1, 2),
            (1, -2), (1, 2), (2, -1), (2, 1),
        ];
        for &(dr, dc) in &KN {
            let nr = tr + dr;
            let nc = tc + dc;
            if in_bounds(nr, nc) && self.board[sq(nr, nc)] == KNIGHT * by_side {
                return true;
            }
        }

        // King
        for dr in -1..=1 {
            for dc in -1..=1 {
                if dr == 0 && dc == 0 {
                    continue;
                }
                let nr = tr + dr;
                let nc = tc + dc;
                if in_bounds(nr, nc) && self.board[sq(nr, nc)] == KING * by_side {
                    return true;
                }
            }
        }

        // Rook / Queen
        for &(dr, dc) in &[(-1, 0), (1, 0), (0, -1), (0, 1)] {
            let mut nr = tr + dr;
            let mut nc = tc + dc;
            while in_bounds(nr, nc) {
                let p = self.board[sq(nr, nc)];
                if p != 0 {
                    if p == ROOK * by_side || p == QUEEN * by_side {
                        return true;
                    }
                    break;
                }
                nr += dr;
                nc += dc;
            }
        }

        // Bishop / Queen
        for &(dr, dc) in &[(-1, -1), (-1, 1), (1, -1), (1, 1)] {
            let mut nr = tr + dr;
            let mut nc = tc + dc;
            while in_bounds(nr, nc) {
                let p = self.board[sq(nr, nc)];
                if p != 0 {
                    if p == BISHOP * by_side || p == QUEEN * by_side {
                        return true;
                    }
                    break;
                }
                nr += dr;
                nc += dc;
            }
        }

        false
    }

    fn king_sq(&self, side: i8) -> Option<usize> {
        let target = KING * side;
        (0..64).find(|&i| self.board[i] == target)
    }

    fn in_check(&self, side: i8) -> bool {
        match self.king_sq(side) {
            Some(k) => self.is_attacked(k, -side),
            None => true,
        }
    }

    fn make_move(&mut self, m: Move) -> Undo {
        let from = m.from as usize;
        let to = m.to as usize;
        let piece = self.board[from];
        let captured = self.board[to];
        let undo = Undo {
            captured,
            castling: self.castling,
            ep: self.ep,
        };

        self.board[from] = 0;
        if m.flags == 1 {
            // En passant
            let cap_sq = if self.side > 0 { to + 8 } else { to - 8 };
            self.board[cap_sq] = 0;
            self.board[to] = piece;
        } else if m.flags == 2 {
            // Castling
            self.board[to] = piece;
            match to {
                62 => {
                    self.board[63] = 0;
                    self.board[61] = ROOK;
                }
                58 => {
                    self.board[56] = 0;
                    self.board[59] = ROOK;
                }
                6 => {
                    self.board[7] = 0;
                    self.board[5] = -ROOK;
                }
                2 => {
                    self.board[0] = 0;
                    self.board[3] = -ROOK;
                }
                _ => {}
            }
        } else if m.promo != 0 {
            self.board[to] = (m.promo as i8) * self.side;
        } else {
            self.board[to] = piece;
        }

        self.castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
        self.ep = if piece.abs() == PAWN && (from as i32 - to as i32).abs() == 16 {
            ((from + to) / 2) as i8
        } else {
            -1
        };
        self.side = -self.side;
        undo
    }

    fn unmake_move(&mut self, m: Move, undo: Undo) {
        self.side = -self.side;
        let from = m.from as usize;
        let to = m.to as usize;
        let placed = self.board[to];
        let orig = if m.promo != 0 {
            PAWN * self.side
        } else {
            placed
        };

        self.board[from] = orig;
        self.board[to] = undo.captured;

        if m.flags == 1 {
            let cap_sq = if self.side > 0 { to + 8 } else { to - 8 };
            self.board[cap_sq] = -PAWN * self.side;
        } else if m.flags == 2 {
            match to {
                62 => {
                    self.board[61] = 0;
                    self.board[63] = ROOK;
                }
                58 => {
                    self.board[59] = 0;
                    self.board[56] = ROOK;
                }
                6 => {
                    self.board[5] = 0;
                    self.board[7] = -ROOK;
                }
                2 => {
                    self.board[3] = 0;
                    self.board[0] = -ROOK;
                }
                _ => {}
            }
        }

        self.castling = undo.castling;
        self.ep = undo.ep;
    }

    fn gen_legal(&mut self, captures_only: bool, out: &mut [Move; 218]) -> usize {
        let mut pseudo = [Move::default(); 218];
        let mut pn = 0usize;
        let side = self.side;

        let mut add = |m: Move| {
            if pn < pseudo.len() {
                pseudo[pn] = m;
                pn += 1;
            }
        };

        for from in 0..64 {
            let p = self.board[from];
            if p == 0 || (p > 0) != (side > 0) {
                continue;
            }
            let r = (from / 8) as i32;
            let c = (from % 8) as i32;
            let kind = p.abs();

            match kind {
                PAWN => {
                    let dir = if side > 0 { -1 } else { 1 };
                    let start_row = if side > 0 { 6 } else { 1 };
                    let promo_row = if side > 0 { 0 } else { 7 };

                    let nr = r + dir;
                    if (0..8).contains(&nr) {
                        // Captures
                        for dc in [-1, 1] {
                            let nc = c + dc;
                            if !(0..8).contains(&nc) {
                                continue;
                            }
                            let to = sq(nr, nc);
                            let target = self.board[to];
                            if target != 0 && (target > 0) != (side > 0) {
                                if nr == promo_row {
                                    for pr in [QUEEN as u8, KNIGHT as u8] {
                                        add(Move {
                                            from: from as u8,
                                            to: to as u8,
                                            promo: pr,
                                            flags: 0,
                                            score: 12_000 + VAL[target.unsigned_abs() as usize] * 10 + VAL[pr as usize],
                                        });
                                    }
                                } else {
                                    add(Move {
                                        from: from as u8,
                                        to: to as u8,
                                        promo: 0,
                                        flags: 0,
                                        score: 10_000 + VAL[target.unsigned_abs() as usize] * 10 - VAL[PAWN as usize],
                                    });
                                }
                            } else if self.ep >= 0 && to == self.ep as usize {
                                add(Move {
                                    from: from as u8,
                                    to: to as u8,
                                    promo: 0,
                                    flags: 1,
                                    score: 10_900,
                                });
                            }
                        }

                        // Quiet pushes & push promotions
                        let to1 = sq(nr, c);
                        if self.board[to1] == 0 {
                            if nr == promo_row {
                                for pr in [QUEEN as u8, KNIGHT as u8] {
                                    add(Move {
                                        from: from as u8,
                                        to: to1 as u8,
                                        promo: pr,
                                        flags: 0,
                                        score: 11_000 + VAL[pr as usize],
                                    });
                                }
                            } else if !captures_only {
                                add(Move {
                                    from: from as u8,
                                    to: to1 as u8,
                                    promo: 0,
                                    flags: 0,
                                    score: 0,
                                });
                                if r == start_row {
                                    let to2 = sq(r + dir * 2, c);
                                    if self.board[to2] == 0 {
                                        add(Move {
                                            from: from as u8,
                                            to: to2 as u8,
                                            promo: 0,
                                            flags: 0,
                                            score: 10,
                                        });
                                    }
                                }
                            }
                        }
                    }
                }
                KNIGHT => {
                    const KN: [(i32, i32); 8] = [
                        (-2, -1), (-2, 1), (-1, -2), (-1, 2),
                        (1, -2), (1, 2), (2, -1), (2, 1),
                    ];
                    for &(dr, dc) in &KN {
                        let nr = r + dr;
                        let nc = c + dc;
                        if !in_bounds(nr, nc) {
                            continue;
                        }
                        let to = sq(nr, nc);
                        let target = self.board[to];
                        if target == 0 {
                            if !captures_only {
                                add(Move { from: from as u8, to: to as u8, promo: 0, flags: 0, score: 5 });
                            }
                        } else if (target > 0) != (side > 0) {
                            add(Move {
                                from: from as u8,
                                to: to as u8,
                                promo: 0,
                                flags: 0,
                                score: 10_000 + VAL[target.unsigned_abs() as usize] * 10 - VAL[KNIGHT as usize],
                            });
                        }
                    }
                }
                BISHOP | ROOK | QUEEN => {
                    let dirs: &[(i32, i32)] = match kind {
                        BISHOP => &[(-1, -1), (-1, 1), (1, -1), (1, 1)],
                        ROOK => &[(-1, 0), (1, 0), (0, -1), (0, 1)],
                        _ => &[
                            (-1, -1), (-1, 1), (1, -1), (1, 1),
                            (-1, 0), (1, 0), (0, -1), (0, 1),
                        ],
                    };
                    for &(dr, dc) in dirs {
                        let mut nr = r + dr;
                        let mut nc = c + dc;
                        while in_bounds(nr, nc) {
                            let to = sq(nr, nc);
                            let target = self.board[to];
                            if target == 0 {
                                if !captures_only {
                                    add(Move { from: from as u8, to: to as u8, promo: 0, flags: 0, score: 0 });
                                }
                            } else {
                                if (target > 0) != (side > 0) {
                                    add(Move {
                                        from: from as u8,
                                        to: to as u8,
                                        promo: 0,
                                        flags: 0,
                                        score: 10_000 + VAL[target.unsigned_abs() as usize] * 10 - VAL[kind as usize],
                                    });
                                }
                                break;
                            }
                            nr += dr;
                            nc += dc;
                        }
                    }
                }
                KING => {
                    for dr in -1..=1 {
                        for dc in -1..=1 {
                            if dr == 0 && dc == 0 {
                                continue;
                            }
                            let nr = r + dr;
                            let nc = c + dc;
                            if !in_bounds(nr, nc) {
                                continue;
                            }
                            let to = sq(nr, nc);
                            let target = self.board[to];
                            if target == 0 {
                                if !captures_only {
                                    add(Move { from: from as u8, to: to as u8, promo: 0, flags: 0, score: -5 });
                                }
                            } else if (target > 0) != (side > 0) {
                                add(Move {
                                    from: from as u8,
                                    to: to as u8,
                                    promo: 0,
                                    flags: 0,
                                    score: 10_000 + VAL[target.unsigned_abs() as usize] * 10 - 100,
                                });
                            }
                        }
                    }

                    // Castling
                    if !captures_only {
                        if side > 0 && from == 60 {
                            if (self.castling & 1) != 0
                                && self.board[61] == 0
                                && self.board[62] == 0
                                && self.board[63] == ROOK
                                && !self.is_attacked(60, -1)
                                && !self.is_attacked(61, -1)
                                && !self.is_attacked(62, -1)
                            {
                                add(Move { from: 60, to: 62, promo: 0, flags: 2, score: 60 });
                            }
                            if (self.castling & 2) != 0
                                && self.board[59] == 0
                                && self.board[58] == 0
                                && self.board[57] == 0
                                && self.board[56] == ROOK
                                && !self.is_attacked(60, -1)
                                && !self.is_attacked(59, -1)
                                && !self.is_attacked(58, -1)
                            {
                                add(Move { from: 60, to: 58, promo: 0, flags: 2, score: 50 });
                            }
                        } else if side < 0 && from == 4 {
                            if (self.castling & 4) != 0
                                && self.board[5] == 0
                                && self.board[6] == 0
                                && self.board[7] == -ROOK
                                && !self.is_attacked(4, 1)
                                && !self.is_attacked(5, 1)
                                && !self.is_attacked(6, 1)
                            {
                                add(Move { from: 4, to: 6, promo: 0, flags: 2, score: 60 });
                            }
                            if (self.castling & 8) != 0
                                && self.board[3] == 0
                                && self.board[2] == 0
                                && self.board[1] == 0
                                && self.board[0] == -ROOK
                                && !self.is_attacked(4, 1)
                                && !self.is_attacked(3, 1)
                                && !self.is_attacked(2, 1)
                            {
                                add(Move { from: 4, to: 2, promo: 0, flags: 2, score: 50 });
                            }
                        }
                    }
                }
                _ => {}
            }
        }

        let mut ln = 0usize;
        for &m in &pseudo[..pn] {
            let undo = self.make_move(m);
            let ok = !self.in_check(side);
            self.unmake_move(m, undo);
            if ok {
                out[ln] = m;
                ln += 1;
            }
        }
        out[..ln].sort_unstable_by(|a, b| b.score.cmp(&a.score));
        ln
    }

    fn evaluate(&self) -> i32 {
        let mut total = 0i32;
        for i in 0..64 {
            let p = self.board[i];
            if p == 0 {
                continue;
            }
            let kind = p.abs();
            let pst_idx = if p > 0 { i } else { (7 - (i / 8)) * 8 + (i % 8) };
            let pst = match kind {
                PAWN => PAWN_PST[pst_idx],
                KNIGHT => KNIGHT_PST[pst_idx],
                BISHOP => BISHOP_PST[pst_idx],
                ROOK => ROOK_PST[pst_idx],
                KING => KING_PST[pst_idx],
                _ => 0,
            };
            let v = VAL[kind as usize] + pst;
            if p > 0 {
                total += v;
            } else {
                total -= v;
            }
        }
        total * (self.side as i32)
    }
}

fn quiescence(pos: &mut Pos, mut alpha: i32, beta: i32, depth: i32) -> i32 {
    let stand = pos.evaluate();
    if depth <= 0 || stand >= beta {
        return stand;
    }
    let mut best = stand;
    if best > alpha {
        alpha = best;
    }

    let mut moves = [Move::default(); 218];
    let n = pos.gen_legal(true, &mut moves);
    for &m in &moves[..n] {
        let undo = pos.make_move(m);
        let score = -quiescence(pos, -beta, -alpha, depth - 1);
        pos.unmake_move(m, undo);
        if score > best {
            best = score;
        }
        if best > alpha {
            alpha = best;
        }
        if alpha >= beta {
            break;
        }
    }
    best
}

fn negamax(pos: &mut Pos, depth: i32, mut alpha: i32, beta: i32) -> i32 {
    if depth <= 0 {
        return quiescence(pos, alpha, beta, 3);
    }
    let mut moves = [Move::default(); 218];
    let n = pos.gen_legal(false, &mut moves);
    if n == 0 {
        if pos.in_check(pos.side) {
            return -100_000 - depth * 16;
        }
        return 0; // Stalemate
    }

    let mut best = i32::MIN + 1;
    for &m in &moves[..n] {
        let undo = pos.make_move(m);
        let score = -negamax(pos, depth - 1, -beta, -alpha);
        pos.unmake_move(m, undo);
        if score > best {
            best = score;
        }
        if best > alpha {
            alpha = best;
        }
        if alpha >= beta {
            break;
        }
    }
    best
}

fn encode_move(m: Move) -> i32 {
    (m.from as i32) | ((m.to as i32) << 6) | ((m.promo as i32) << 12)
}

pub fn choose_move(
    board: &[i8; 64],
    side: i8,
    castling: u8,
    ep: i8,
    level: u8,
    seed: u32,
) -> i32 {
    let mut pos = Pos {
        board: *board,
        side,
        castling,
        ep,
    };
    let mut rng = seed;
    let mut moves = [Move::default(); 218];
    let n = pos.gen_legal(false, &mut moves);
    if n == 0 {
        return -1;
    }
    if n == 1 {
        return encode_move(moves[0]);
    }

    if level == 0 {
        let mut caps = [Move::default(); 218];
        let mut cn = 0;
        for &m in &moves[..n] {
            if pos.board[m.to as usize] != 0 || m.flags == 1 {
                caps[cn] = m;
                cn += 1;
            }
        }
        if cn > 0 && (next_rand(&mut rng) % 100) < 55 {
            return encode_move(caps[(next_rand(&mut rng) as usize) % cn]);
        }
        return encode_move(moves[(next_rand(&mut rng) as usize) % n]);
    }

    // Nhờ tốc độ WASM, mức Khó tìm tới độ sâu 4 (mạnh hơn JS depth 3 mà vẫn siêu nhanh!)
    let depth = if level >= 2 { 4 } else { 2 };
    let mut scored = [(Move::default(), i32::MIN); 218];
    let mut alpha = -200_000;

    for i in 0..n {
        let m = moves[i];
        let undo = pos.make_move(m);
        let beta = if alpha <= -190_000 {
            200_000
        } else if level == 1 {
            -(alpha - 45)
        } else {
            -alpha
        };
        let score = -negamax(&mut pos, depth - 1, -200_000, beta);
        pos.unmake_move(m, undo);

        if score > alpha {
            alpha = score;
        }
        let jitter = if score.abs() >= 80_000 {
            0
        } else {
            (next_rand(&mut rng) % 4) as i32
        };
        scored[i] = (m, score + jitter);
    }

    scored[..n].sort_unstable_by(|a, b| b.1.cmp(&a.1));

    if level == 1 && n > 2 && (next_rand(&mut rng) % 100) < 15 {
        let top = n.min(3);
        return encode_move(scored[(next_rand(&mut rng) as usize) % top].0);
    }

    encode_move(scored[0].0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_back_rank_mate_in_one() {
        let mut board = [0i8; 64];
        board[sq(0, 6)] = -KING; // g8
        board[sq(1, 5)] = -PAWN; // f7
        board[sq(1, 6)] = -PAWN; // g7
        board[sq(1, 7)] = -PAWN; // h7
        board[sq(7, 4)] = KING;  // e1
        board[sq(7, 3)] = ROOK;  // d1
        let m = choose_move(&board, 1, 0, -1, 2, 123);
        assert!(m >= 0);
        let from = (m & 63) as usize;
        let to = ((m >> 6) & 63) as usize;
        assert_eq!(from, sq(7, 3));
        assert_eq!(to, sq(0, 3)); // Rd8#
    }

    #[test]
    fn plays_legal_opening_move() {
        let mut board = [0i8; 64];
        let back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
        for c in 0..8 {
            board[sq(0, c)] = -back[c as usize];
            board[sq(1, c)] = -PAWN;
            board[sq(6, c)] = PAWN;
            board[sq(7, c)] = back[c as usize];
        }
        let m = choose_move(&board, 1, 15, -1, 2, 99);
        assert!(m >= 0);
    }
}
