//! Zero-allocation Checkers (8×8 Draughts) alpha-beta engine.
//! Encoding: 0 empty, +1 red man, +2 red king, -1 white man, -2 white king.
//! Red moves upward (y decreasing, crowns at y=0); White moves downward (y increasing, crowns at y=7).

#[derive(Clone, Copy)]
pub struct Move {
    pub path: [u8; 12],
    pub path_len: u8,
    pub caps: [u8; 11],
    pub cap_len: u8,
    pub crowned: bool,
}

impl Move {
    const fn empty() -> Self {
        Self {
            path: [0; 12],
            path_len: 0,
            caps: [0; 11],
            cap_len: 0,
            crowned: false,
        }
    }
}

#[inline]
fn crowns(side: i8, y: i32) -> bool {
    (side > 0 && y == 0) || (side < 0 && y == 7)
}

#[inline]
fn dirs(piece: i8) -> (&'static [(i32, i32)], usize) {
    const ALL: [(i32, i32); 4] = [(-1, -1), (1, -1), (-1, 1), (1, 1)];
    const RED: [(i32, i32); 2] = [(-1, -1), (1, -1)];
    const WHITE: [(i32, i32); 2] = [(-1, 1), (1, 1)];
    if piece.abs() == 2 {
        (&ALL, 4)
    } else if piece > 0 {
        (&RED, 2)
    } else {
        (&WHITE, 2)
    }
}

fn collect_jumps(
    board: &mut [i8; 64],
    side: i8,
    cur: usize,
    cur_move: Move,
    out: &mut [Move; 96],
    out_len: &mut usize,
) {
    let piece = board[cur];
    let x = (cur % 8) as i32;
    let y = (cur / 8) as i32;
    let (ds, dlen) = dirs(piece);
    let mut found = false;

    for &(dx, dy) in &ds[..dlen] {
        let tx = x + dx * 2;
        let ty = y + dy * 2;
        if !(0..8).contains(&tx) || !(0..8).contains(&ty) {
            continue;
        }
        let mid = ((y + dy) * 8 + (x + dx)) as usize;
        let dst = (ty * 8 + tx) as usize;
        if board[mid] * side < 0 && board[dst] == 0 {
            found = true;
            let cap_piece = board[mid];
            let now_crown = piece.abs() == 1 && crowns(side, ty);
            board[cur] = 0;
            board[mid] = 0;
            board[dst] = if now_crown { side * 2 } else { piece };

            let mut nm = cur_move;
            if (nm.path_len as usize) < 12 && (nm.cap_len as usize) < 11 {
                nm.path[nm.path_len as usize] = dst as u8;
                nm.path_len += 1;
                nm.caps[nm.cap_len as usize] = mid as u8;
                nm.cap_len += 1;
                nm.crowned = nm.crowned || now_crown;
                if now_crown {
                    if *out_len < 96 {
                        out[*out_len] = nm;
                        *out_len += 1;
                    }
                } else {
                    collect_jumps(board, side, dst, nm, out, out_len);
                }
            }

            board[cur] = piece;
            board[mid] = cap_piece;
            board[dst] = 0;
        }
    }

    if !found && cur_move.cap_len > 0 && *out_len < 96 {
        out[*out_len] = cur_move;
        *out_len += 1;
    }
}

fn gen_moves(board: &mut [i8; 64], side: i8, out: &mut [Move; 96]) -> usize {
    let mut len = 0usize;
    for i in 0..64 {
        if board[i] * side > 0 {
            let mut m = Move::empty();
            m.path[0] = i as u8;
            m.path_len = 1;
            collect_jumps(board, side, i, m, out, &mut len);
        }
    }
    if len > 0 {
        return len;
    }

    for i in 0..64 {
        let piece = board[i];
        if piece * side <= 0 {
            continue;
        }
        let x = (i % 8) as i32;
        let y = (i / 8) as i32;
        let (ds, dlen) = dirs(piece);
        for &(dx, dy) in &ds[..dlen] {
            let tx = x + dx;
            let ty = y + dy;
            if !(0..8).contains(&tx) || !(0..8).contains(&ty) {
                continue;
            }
            let dst = (ty * 8 + tx) as usize;
            if board[dst] == 0 && len < 96 {
                let mut m = Move::empty();
                m.path[0] = i as u8;
                m.path[1] = dst as u8;
                m.path_len = 2;
                m.crowned = piece.abs() == 1 && crowns(side, ty);
                out[len] = m;
                len += 1;
            }
        }
    }
    len
}

fn evaluate(board: &[i8; 64], side: i8) -> i32 {
    let mut score = 0i32;
    for i in 0..64 {
        let p = board[i];
        if p == 0 {
            continue;
        }
        let x = (i % 8) as i32;
        let y = (i / 8) as i32;
        let is_king = p.abs() == 2;
        let mut val = if is_king { 195 } else { 100 };
        if !is_king {
            let adv = if p > 0 { 7 - y } else { y };
            val += adv * 6;
            if (p > 0 && y == 7) || (p < 0 && y == 0) {
                val += 14;
            }
        } else {
            let dist = (x * 2 - 7).abs() + (y * 2 - 7).abs();
            val += (14 - dist) * 2;
        }
        if (2..=5).contains(&x) && (2..=5).contains(&y) {
            val += 8;
        }
        score += if p * side > 0 { val } else { -val };
    }
    score
}

fn apply_move(board: &mut [i8; 64], mv: &Move, side: i8) -> (i8, [i8; 11]) {
    let from = mv.path[0] as usize;
    let to = mv.path[(mv.path_len - 1) as usize] as usize;
    let orig = board[from];
    let mut saved = [0i8; 11];
    board[from] = 0;
    for k in 0..(mv.cap_len as usize) {
        let c = mv.caps[k] as usize;
        saved[k] = board[c];
        board[c] = 0;
    }
    board[to] = if mv.crowned { side * 2 } else { orig };
    (orig, saved)
}

fn undo_move(board: &mut [i8; 64], mv: &Move, orig: i8, saved: &[i8; 11]) {
    let from = mv.path[0] as usize;
    let to = mv.path[(mv.path_len - 1) as usize] as usize;
    board[to] = 0;
    for k in 0..(mv.cap_len as usize) {
        board[mv.caps[k] as usize] = saved[k];
    }
    board[from] = orig;
}

fn negamax(board: &mut [i8; 64], side: i8, depth: u8, mut alpha: i32, beta: i32) -> i32 {
    let mut moves = [Move::empty(); 96];
    let len = gen_moves(board, side, &mut moves);
    if len == 0 {
        return -50_000 - (depth as i32) * 16;
    }
    if depth == 0 {
        return evaluate(board, side);
    }

    let mut best = -100_000;
    for mv in &moves[..len] {
        let (orig, saved) = apply_move(board, mv, side);
        let score = -negamax(board, -side, depth - 1, -beta, -alpha);
        undo_move(board, mv, orig, &saved);
        if score > best {
            best = score;
        }
        if score > alpha {
            alpha = score;
        }
        if alpha >= beta {
            break;
        }
    }
    best
}

pub fn choose_move(
    input: &[i8; 64],
    side: i8,
    level: u8,
    mut seed: u32,
) -> Option<Move> {
    let mut board = *input;
    let mut moves = [Move::empty(); 96];
    let len = gen_moves(&mut board, side, &mut moves);
    if len == 0 {
        return None;
    }
    if len == 1 {
        return Some(moves[0]);
    }

    let mut next_rand = || -> u32 {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed >> 16
    };

    if level == 0 {
        return Some(moves[(next_rand() as usize) % len]);
    }

    let depth: u8 = if level == 1 { 4 } else { 7 };
    let mut best_mv = moves[0];
    let mut best_score = -200_000;
    let mut alpha = -200_000;

    for mv in &moves[..len] {
        let (orig, saved) = apply_move(&mut board, mv, side);
        let raw = -negamax(&mut board, -side, depth - 1, -200_000, -alpha);
        undo_move(&mut board, mv, orig, &saved);
        let jitter = if level == 1 { (next_rand() % 8) as i32 } else { (next_rand() % 2) as i32 };
        let score = if raw.abs() >= 40_000 { raw } else { raw + jitter };
        if score > best_score {
            best_score = score;
            best_mv = *mv;
        }
        if raw > alpha {
            alpha = raw;
        }
    }
    Some(best_mv)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn enforces_double_jump() {
        let mut b = [0i8; 64];
        b[6 * 8 + 1] = 1;  // red at (1,6)
        b[5 * 8 + 2] = -1; // white at (2,5)
        b[3 * 8 + 4] = -1; // white at (4,3)
        let mv = choose_move(&b, 1, 2, 11).unwrap();
        assert_eq!(mv.cap_len, 2);
        assert_eq!(mv.path[0], (6 * 8 + 1) as u8);
        assert_eq!(mv.path[2], (2 * 8 + 5) as u8);
    }
}
