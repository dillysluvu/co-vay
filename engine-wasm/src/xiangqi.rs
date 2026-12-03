const W: i32 = 9;
const H: i32 = 10;

// Piece codes: +1..+7 Red, -1..-7 Black
const KING: i8 = 1;
const ADVISOR: i8 = 2;
const ELEPHANT: i8 = 3;
const HORSE: i8 = 4;
const ROOK: i8 = 5;
const CANNON: i8 = 6;
const PAWN: i8 = 7;

const PIECE_VAL: [i32; 8] = [0, 100_000, 120, 120, 420, 900, 460, 100];

#[derive(Copy, Clone, Default)]
struct Move {
    from: u8,
    to: u8,
    score: i32,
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
fn in_bounds(x: i32, y: i32) -> bool {
    (0..W).contains(&x) && (0..H).contains(&y)
}

#[inline]
fn idx(x: i32, y: i32) -> usize {
    (y * W + x) as usize
}

#[inline]
fn in_palace(x: i32, y: i32, side: i8) -> bool {
    if !(3..=5).contains(&x) {
        return false;
    }
    if side > 0 {
        (7..=9).contains(&y)
    } else {
        (0..=2).contains(&y)
    }
}

fn find_king(board: &[i8; 90], side: i8) -> i32 {
    let target = KING * side;
    for i in 0..90 {
        if board[i] == target {
            return i as i32;
        }
    }
    -1
}

fn kings_facing(board: &[i8; 90]) -> bool {
    let rk = find_king(board, 1);
    let bk = find_king(board, -1);
    if rk < 0 || bk < 0 {
        return false;
    }
    let rx = rk % W;
    let bx = bk % W;
    if rx != bx {
        return false;
    }
    let min_y = (bk / W).min(rk / W);
    let max_y = (bk / W).max(rk / W);
    for y in (min_y + 1)..max_y {
        if board[idx(rx, y)] != 0 {
            return false;
        }
    }
    true
}

fn pseudo_moves_from(board: &[i8; 90], from: usize, out: &mut [u8; 32]) -> usize {
    let piece = board[from];
    if piece == 0 {
        return 0;
    }
    let side = if piece > 0 { 1i8 } else { -1i8 };
    let kind = piece.abs();
    let x = (from as i32) % W;
    let y = (from as i32) / W;
    let mut n = 0usize;

    let mut push = |nx: i32, ny: i32| {
        if !in_bounds(nx, ny) {
            return;
        }
        let target = board[idx(nx, ny)];
        if target == 0 || (target > 0) != (side > 0) {
            out[n] = idx(nx, ny) as u8;
            n += 1;
        }
    };

    match kind {
        KING => {
            for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                let nx = x + dx;
                let ny = y + dy;
                if in_palace(nx, ny, side) {
                    push(nx, ny);
                }
            }
        }
        ADVISOR => {
            for &(dx, dy) in &[(1, 1), (1, -1), (-1, 1), (-1, -1)] {
                let nx = x + dx;
                let ny = y + dy;
                if in_palace(nx, ny, side) {
                    push(nx, ny);
                }
            }
        }
        ELEPHANT => {
            for &(dx, dy) in &[(2, 2), (2, -2), (-2, 2), (-2, -2)] {
                let nx = x + dx;
                let ny = y + dy;
                if !in_bounds(nx, ny) {
                    continue;
                }
                if side > 0 && ny < 5 {
                    continue;
                }
                if side < 0 && ny > 4 {
                    continue;
                }
                if board[idx(x + dx / 2, y + dy / 2)] != 0 {
                    continue;
                }
                push(nx, ny);
            }
        }
        HORSE => {
            const STEPS: [(i32, i32, i32, i32); 8] = [
                (1, 2, 0, 1),
                (-1, 2, 0, 1),
                (1, -2, 0, -1),
                (-1, -2, 0, -1),
                (2, 1, 1, 0),
                (2, -1, 1, 0),
                (-2, 1, -1, 0),
                (-2, -1, -1, 0),
            ];
            for &(dx, dy, lx, ly) in &STEPS {
                let nx = x + dx;
                let ny = y + dy;
                if !in_bounds(nx, ny) {
                    continue;
                }
                if board[idx(x + lx, y + ly)] != 0 {
                    continue;
                }
                push(nx, ny);
            }
        }
        ROOK => {
            for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                let mut nx = x + dx;
                let mut ny = y + dy;
                while in_bounds(nx, ny) {
                    let target = board[idx(nx, ny)];
                    if target == 0 {
                        out[n] = idx(nx, ny) as u8;
                        n += 1;
                    } else {
                        if (target > 0) != (side > 0) {
                            out[n] = idx(nx, ny) as u8;
                            n += 1;
                        }
                        break;
                    }
                    nx += dx;
                    ny += dy;
                }
            }
        }
        CANNON => {
            for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                let mut nx = x + dx;
                let mut ny = y + dy;
                let mut jumped = false;
                while in_bounds(nx, ny) {
                    let target = board[idx(nx, ny)];
                    if !jumped {
                        if target == 0 {
                            out[n] = idx(nx, ny) as u8;
                            n += 1;
                        } else {
                            jumped = true;
                        }
                    } else if target != 0 {
                        if (target > 0) != (side > 0) {
                            out[n] = idx(nx, ny) as u8;
                            n += 1;
                        }
                        break;
                    }
                    nx += dx;
                    ny += dy;
                }
            }
        }
        PAWN => {
            let forward = if side > 0 { -1 } else { 1 };
            push(x, y + forward);
            let crossed = if side > 0 { y <= 4 } else { y >= 5 };
            if crossed {
                push(x - 1, y);
                push(x + 1, y);
            }
        }
        _ => {}
    }

    n
}

fn is_in_check(board: &[i8; 90], side: i8) -> bool {
    let king = find_king(board, side);
    if king < 0 {
        return true;
    }
    if kings_facing(board) {
        return true;
    }
    let opp = -side;
    let mut buf = [0u8; 32];
    for i in 0..90 {
        let p = board[i];
        if p == 0 || (p > 0) != (opp > 0) {
            continue;
        }
        let n = pseudo_moves_from(board, i, &mut buf);
        for &to in &buf[..n] {
            if to as i32 == king {
                return true;
            }
        }
    }
    false
}

fn gen_legal_moves(board: &mut [i8; 90], side: i8, captures_only: bool, out: &mut [Move; 128]) -> usize {
    let mut n = 0usize;
    let mut buf = [0u8; 32];
    for from in 0..90 {
        let p = board[from];
        if p == 0 || (p > 0) != (side > 0) {
            continue;
        }
        let cnt = pseudo_moves_from(board, from, &mut buf);
        for &to_u8 in &buf[..cnt] {
            let to = to_u8 as usize;
            let captured = board[to];
            if captures_only && captured == 0 {
                continue;
            }
            board[to] = p;
            board[from] = 0;
            let illegal = kings_facing(board) || is_in_check(board, side);
            board[from] = p;
            board[to] = captured;
            if !illegal && n < out.len() {
                let cap_val = PIECE_VAL[captured.unsigned_abs() as usize];
                let att_val = PIECE_VAL[p.unsigned_abs() as usize];
                let score = if captured != 0 {
                    10_000 + cap_val * 10 - att_val
                } else {
                    0
                };
                out[n] = Move {
                    from: from as u8,
                    to: to_u8,
                    score,
                };
                n += 1;
            }
        }
    }
    out[..n].sort_unstable_by(|a, b| b.score.cmp(&a.score));
    n
}

fn evaluate(board: &[i8; 90], side: i8) -> i32 {
    let mut score = 0i32;
    for i in 0..90 {
        let p = board[i];
        if p == 0 {
            continue;
        }
        let p_side = if p > 0 { 1i8 } else { -1i8 };
        let kind = p.abs();
        let x = (i as i32) % W;
        let y = (i as i32) / W;
        let mut val = PIECE_VAL[kind as usize];

        let center_bonus = (4 - (x - 4).abs()) * 6;
        if kind == PAWN {
            let crossed = if p_side > 0 { y <= 4 } else { y >= 5 };
            if crossed {
                val += 65 + center_bonus;
            }
        } else if kind == HORSE || kind == CANNON {
            val += center_bonus;
        } else if kind == ROOK {
            val += (4 - (x - 4).abs()) * 4;
        }

        if p_side == side {
            score += val;
        } else {
            score -= val;
        }
    }
    score
}

fn quiescence(board: &mut [i8; 90], side: i8, mut alpha: i32, beta: i32, depth: i32) -> i32 {
    let stand = evaluate(board, side);
    if depth <= 0 || stand >= beta {
        return stand;
    }
    let mut best = stand;
    if best > alpha {
        alpha = best;
    }

    let mut moves = [Move::default(); 128];
    let n = gen_legal_moves(board, side, true, &mut moves);
    for m in &moves[..n] {
        let from = m.from as usize;
        let to = m.to as usize;
        let p = board[from];
        let cap = board[to];
        board[to] = p;
        board[from] = 0;
        let score = -quiescence(board, -side, -beta, -alpha, depth - 1);
        board[from] = p;
        board[to] = cap;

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

fn negamax(board: &mut [i8; 90], side: i8, depth: i32, mut alpha: i32, beta: i32) -> i32 {
    if depth <= 0 {
        return quiescence(board, side, alpha, beta, 2);
    }
    let mut moves = [Move::default(); 128];
    let n = gen_legal_moves(board, side, false, &mut moves);
    if n == 0 {
        return -90_000 - depth * 16;
    }

    let mut best = i32::MIN + 1;
    for m in &moves[..n] {
        let from = m.from as usize;
        let to = m.to as usize;
        let p = board[from];
        let cap = board[to];
        board[to] = p;
        board[from] = 0;
        let score = -negamax(board, -side, depth - 1, -beta, -alpha);
        board[from] = p;
        board[to] = cap;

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

pub fn choose_move(initial: &[i8; 90], side: i8, level: u8, seed: u32) -> i32 {
    let mut board = *initial;
    let mut rng = seed;
    let mut moves = [Move::default(); 128];
    let n = gen_legal_moves(&mut board, side, false, &mut moves);
    if n == 0 {
        return -1;
    }
    if n == 1 {
        return ((moves[0].from as i32) << 8) | (moves[0].to as i32);
    }

    if level == 0 {
        let mut caps = [Move::default(); 128];
        let mut cn = 0;
        for m in &moves[..n] {
            if board[m.to as usize] != 0 {
                caps[cn] = *m;
                cn += 1;
            }
        }
        if cn > 0 && (next_rand(&mut rng) % 100) < 55 {
            let pick = caps[(next_rand(&mut rng) as usize) % cn];
            return ((pick.from as i32) << 8) | (pick.to as i32);
        }
        let pick = moves[(next_rand(&mut rng) as usize) % n];
        return ((pick.from as i32) << 8) | (pick.to as i32);
    }

    let depth = if level >= 2 { 3 } else { 1 };
    let mut scored = [(Move::default(), i32::MIN); 128];
    let mut alpha = -200_000;

    for i in 0..n {
        let m = moves[i];
        let from = m.from as usize;
        let to = m.to as usize;
        let p = board[from];
        let cap = board[to];
        board[to] = p;
        board[from] = 0;
        let beta = if alpha <= -190_000 {
            200_000
        } else if level == 1 {
            -(alpha - 45)
        } else {
            -alpha
        };
        let score = -negamax(&mut board, -side, depth, -200_000, beta);
        board[from] = p;
        board[to] = cap;

        if score > alpha {
            alpha = score;
        }
        let jitter = if score.abs() >= 80_000 {
            0
        } else {
            (next_rand(&mut rng) % 6) as i32
        };
        scored[i] = (m, score + jitter);
    }

    scored[..n].sort_unstable_by(|a, b| b.1.cmp(&a.1));

    if level == 1 && n > 3 && (next_rand(&mut rng) % 100) < 15 {
        let pick = scored[(next_rand(&mut rng) as usize) % 3].0;
        return ((pick.from as i32) << 8) | (pick.to as i32);
    }

    let best = scored[0].0;
    ((best.from as i32) << 8) | (best.to as i32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn avoids_flying_general_and_finds_mate() {
        let mut board = [0i8; 90];
        board[idx(4, 0)] = -KING;
        board[idx(4, 9)] = KING;
        board[idx(4, 5)] = PAWN; // chắn 2 tướng
        board[idx(8, 2)] = ROOK;
        board[idx(0, 1)] = ROOK;
        let m = choose_move(&board, 1, 2, 7);
        assert!(m >= 0);
        let from = ((m >> 8) & 0xff) as usize;
        let to = (m & 0xff) as usize;
        assert_ne!(from, idx(4, 5)); // không được rời cột làm 2 tướng đối mặt
        assert_eq!(to / 9, 0); // xe chiếu hết hàng 0
    }
}
