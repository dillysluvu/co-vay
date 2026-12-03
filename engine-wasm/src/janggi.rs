//! Zero-allocation Janggi (Korean Chess 9×10) alpha-beta + quiescence engine.
//! Encoding: 0 empty; +1..+7 Cho (K,A,E,H,R,C,P); -1..-7 Han.
//! Cho (positive) starts at bottom (y=6..9) moving toward y=0.

const W: i32 = 9;
const H: i32 = 10;

const K: i8 = 1;
const A: i8 = 2;
const E: i8 = 3;
const HR: i8 = 4;
const R: i8 = 5;
const C: i8 = 6;
const P: i8 = 7;

const VALUES: [i32; 8] = [0, 10_000, 300, 300, 500, 1300, 700, 200];

const PALACE_DIAGS: [[usize; 3]; 4] = [
    [3, 13, 23],
    [5, 13, 21],
    [66, 76, 86],
    [68, 76, 84],
];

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

fn palace_diag_neighbors(sq: usize, out: &mut [usize; 4]) -> usize {
    match sq {
        3 | 5 | 21 | 23 => {
            out[0] = 13;
            1
        }
        13 => {
            out[0] = 3;
            out[1] = 5;
            out[2] = 21;
            out[3] = 23;
            4
        }
        66 | 68 | 84 | 86 => {
            out[0] = 76;
            1
        }
        76 => {
            out[0] = 66;
            out[1] = 68;
            out[2] = 84;
            out[3] = 86;
            4
        }
        _ => 0,
    }
}

fn gen_pseudo(board: &[i8; 90], side: i8, out: &mut [(u8, u8); 160]) -> usize {
    let mut len = 0usize;
    let mut push = |f: usize, t: usize| {
        if len < 160 {
            out[len] = (f as u8, t as u8);
            len += 1;
        }
    };

    for sq in 0..90 {
        let p = board[sq];
        if p * side <= 0 {
            continue;
        }
        let kind = p.abs();
        let x = (sq as i32) % W;
        let y = (sq as i32) / W;

        match kind {
            K | A => {
                for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                    let tx = x + dx;
                    let ty = y + dy;
                    if in_palace(tx, ty, side) {
                        let d = idx(tx, ty);
                        if board[d] * side <= 0 {
                            push(sq, d);
                        }
                    }
                }
                let mut nbs = [0usize; 4];
                let nlen = palace_diag_neighbors(sq, &mut nbs);
                for &d in &nbs[..nlen] {
                    if in_palace((d as i32) % W, (d as i32) / W, side) && board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
            }
            R => {
                for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                    let mut tx = x + dx;
                    let mut ty = y + dy;
                    while (0..W).contains(&tx) && (0..H).contains(&ty) {
                        let d = idx(tx, ty);
                        let t = board[d];
                        if t == 0 {
                            push(sq, d);
                        } else {
                            if t * side < 0 {
                                push(sq, d);
                            }
                            break;
                        }
                        tx += dx;
                        ty += dy;
                    }
                }
                for diag in &PALACE_DIAGS {
                    if let Some(pos) = diag.iter().position(|&v| v == sq) {
                        for step in [-1i32, 1i32] {
                            let mut p = pos as i32 + step;
                            while (0..3).contains(&p) {
                                let d = diag[p as usize];
                                let t = board[d];
                                if t == 0 {
                                    push(sq, d);
                                } else {
                                    if t * side < 0 {
                                        push(sq, d);
                                    }
                                    break;
                                }
                                p += step;
                            }
                        }
                    }
                }
            }
            C => {
                for &(dx, dy) in &[(1, 0), (-1, 0), (0, 1), (0, -1)] {
                    let mut tx = x + dx;
                    let mut ty = y + dy;
                    let mut jumped = false;
                    while (0..W).contains(&tx) && (0..H).contains(&ty) {
                        let d = idx(tx, ty);
                        let t = board[d];
                        if !jumped {
                            if t != 0 {
                                if t.abs() == C {
                                    break;
                                }
                                jumped = true;
                            }
                        } else if t == 0 {
                            push(sq, d);
                        } else {
                            if t * side < 0 && t.abs() != C {
                                push(sq, d);
                            }
                            break;
                        }
                        tx += dx;
                        ty += dy;
                    }
                }
                for diag in &PALACE_DIAGS {
                    if sq == diag[0] || sq == diag[2] {
                        let mid = board[diag[1]];
                        if mid != 0 && mid.abs() != C {
                            let far = if sq == diag[0] { diag[2] } else { diag[0] };
                            let ft = board[far];
                            if ft == 0 || (ft * side < 0 && ft.abs() != C) {
                                push(sq, far);
                            }
                        }
                    }
                }
            }
            HR => {
                const JUMPS: [(i32, i32, i32, i32); 8] = [
                    (1, 2, 0, 1), (-1, 2, 0, 1), (1, -2, 0, -1), (-1, -2, 0, -1),
                    (2, 1, 1, 0), (2, -1, 1, 0), (-2, 1, -1, 0), (-2, -1, -1, 0),
                ];
                for &(dx, dy, lx, ly) in &JUMPS {
                    let tx = x + dx;
                    let ty = y + dy;
                    if !(0..W).contains(&tx) || !(0..H).contains(&ty) {
                        continue;
                    }
                    if board[idx(x + lx, y + ly)] != 0 {
                        continue;
                    }
                    let d = idx(tx, ty);
                    if board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
            }
            E => {
                const JUMPS: [(i32, i32, i32, i32, i32, i32); 8] = [
                    (2, 3, 0, 1, 1, 2), (-2, 3, 0, 1, -1, 2),
                    (2, -3, 0, -1, 1, -2), (-2, -3, 0, -1, -1, -2),
                    (3, 2, 1, 0, 2, 1), (3, -2, 1, 0, 2, -1),
                    (-3, 2, -1, 0, -2, 1), (-3, -2, -1, 0, -2, -1),
                ];
                for &(dx, dy, b1x, b1y, b2x, b2y) in &JUMPS {
                    let tx = x + dx;
                    let ty = y + dy;
                    if !(0..W).contains(&tx) || !(0..H).contains(&ty) {
                        continue;
                    }
                    if board[idx(x + b1x, y + b1y)] != 0 || board[idx(x + b2x, y + b2y)] != 0 {
                        continue;
                    }
                    let d = idx(tx, ty);
                    if board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
            }
            P => {
                let fwd = if side > 0 { -1 } else { 1 };
                if (0..H).contains(&(y + fwd)) {
                    let d = idx(x, y + fwd);
                    if board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
                if x > 0 {
                    let d = idx(x - 1, y);
                    if board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
                if x + 1 < W {
                    let d = idx(x + 1, y);
                    if board[d] * side <= 0 {
                        push(sq, d);
                    }
                }
                if in_palace(x, y, -side) {
                    let mut nbs = [0usize; 4];
                    let nlen = palace_diag_neighbors(sq, &mut nbs);
                    for &d in &nbs[..nlen] {
                        let dy = (d as i32) / W - y;
                        if dy * fwd > 0 && board[d] * side <= 0 {
                            push(sq, d);
                        }
                    }
                }
            }
            _ => {}
        }
    }
    len
}

fn is_in_check(board: &[i8; 90], side: i8) -> bool {
    let mut ksq = 99usize;
    for i in 0..90 {
        if board[i] == side * K {
            ksq = i;
            break;
        }
    }
    if ksq == 99 {
        return true;
    }
    let mut moves = [(0u8, 0u8); 160];
    let len = gen_pseudo(board, -side, &mut moves);
    for &(_, to) in &moves[..len] {
        if to as usize == ksq {
            return true;
        }
    }
    false
}

fn evaluate(board: &[i8; 90], side: i8) -> i32 {
    let mut score = 0i32;
    for i in 0..90 {
        let p = board[i];
        if p == 0 {
            continue;
        }
        let kind = p.abs();
        let x = (i as i32) % W;
        let y = (i as i32) / W;
        let mut val = VALUES[kind as usize];
        if kind == P {
            let adv = if p > 0 { 9 - y } else { y };
            val += adv * 12;
        } else if kind == R || kind == HR || kind == C {
            val += (4 - (x - 4).abs()) * 6;
        }
        score += if p * side > 0 { val } else { -val };
    }
    score
}

fn quiescence(board: &mut [i8; 90], side: i8, mut alpha: i32, beta: i32, qdepth: u8) -> i32 {
    let stand = evaluate(board, side);
    if qdepth == 0 {
        return stand;
    }
    let mut best = stand;
    if best >= beta {
        return best;
    }
    if best > alpha {
        alpha = best;
    }

    let mut moves = [(0u8, 0u8); 160];
    let len = gen_pseudo(board, side, &mut moves);
    for &(f, t) in &moves[..len] {
        let cap = board[t as usize];
        if cap == 0 {
            continue;
        }
        let moved = board[f as usize];
        board[t as usize] = moved;
        board[f as usize] = 0;
        let legal = !is_in_check(board, side);
        let score = if legal {
            -quiescence(board, -side, -beta, -alpha, qdepth - 1)
        } else {
            -1_000_000
        };
        board[f as usize] = moved;
        board[t as usize] = cap;
        if !legal {
            continue;
        }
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

fn negamax(board: &mut [i8; 90], side: i8, depth: u8, mut alpha: i32, beta: i32) -> i32 {
    if depth == 0 {
        return quiescence(board, side, alpha, beta, 2);
    }

    let mut moves = [(0u8, 0u8); 160];
    let len = gen_pseudo(board, side, &mut moves);

    // Order captures first
    let mut scores = [0i32; 160];
    for i in 0..len {
        let cap = board[moves[i].1 as usize];
        scores[i] = if cap != 0 {
            VALUES[cap.abs() as usize] * 10 - VALUES[board[moves[i].0 as usize].abs() as usize]
        } else {
            0
        };
    }

    let mut best = -100_000;
    let mut legal_count = 0usize;

    for i in 0..len {
        // Partial selection sort for best next move
        let mut bi = i;
        for j in (i + 1)..len {
            if scores[j] > scores[bi] {
                bi = j;
            }
        }
        moves.swap(i, bi);
        scores.swap(i, bi);

        let (f, t) = moves[i];
        let moved = board[f as usize];
        let cap = board[t as usize];
        board[t as usize] = moved;
        board[f as usize] = 0;
        let legal = !is_in_check(board, side);
        let score = if legal {
            legal_count += 1;
            -negamax(board, -side, depth - 1, -beta, -alpha)
        } else {
            -1_000_000
        };
        board[f as usize] = moved;
        board[t as usize] = cap;
        if !legal {
            continue;
        }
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

    if legal_count == 0 {
        return -90_000 - (depth as i32) * 16;
    }
    best
}

pub fn choose_move(input: &[i8; 90], side: i8, level: u8, mut seed: u32) -> i32 {
    let mut board = *input;
    let mut moves = [(0u8, 0u8); 160];
    let len = gen_pseudo(&board, side, &mut moves);

    let mut legal = [(0u8, 0u8); 160];
    let mut llen = 0usize;
    for &(f, t) in &moves[..len] {
        let moved = board[f as usize];
        let cap = board[t as usize];
        board[t as usize] = moved;
        board[f as usize] = 0;
        if !is_in_check(&board, side) {
            legal[llen] = (f, t);
            llen += 1;
        }
        board[f as usize] = moved;
        board[t as usize] = cap;
    }

    if llen == 0 {
        return -1;
    }
    if llen == 1 {
        return ((legal[0].0 as i32) << 8) | (legal[0].1 as i32);
    }

    let mut next_rand = || -> u32 {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed >> 16
    };

    if level == 0 {
        let mut best_mv = legal[0];
        let mut best_s = -1_000_000;
        for &(f, t) in &legal[..llen] {
            let cap = board[t as usize];
            let s = (if cap != 0 { VALUES[cap.abs() as usize] } else { 0 })
                + (next_rand() % 240) as i32;
            if s > best_s {
                best_s = s;
                best_mv = (f, t);
            }
        }
        return ((best_mv.0 as i32) << 8) | (best_mv.1 as i32);
    }

    let depth: u8 = if level == 1 { 2 } else { 3 };
    let mut best_mv = legal[0];
    let mut best_score = -200_000;
    let mut alpha = -200_000;

    for &(f, t) in &legal[..llen] {
        let moved = board[f as usize];
        let cap = board[t as usize];
        board[t as usize] = moved;
        board[f as usize] = 0;
        let raw = -negamax(&mut board, -side, depth - 1, -200_000, -alpha);
        board[f as usize] = moved;
        board[t as usize] = cap;
        let jitter = if level == 1 { (next_rand() % 12) as i32 } else { (next_rand() % 3) as i32 };
        let score = if raw.abs() >= 80_000 { raw } else { raw + jitter };
        if score > best_score {
            best_score = score;
            best_mv = (f, t);
        }
        if raw > alpha {
            alpha = raw;
        }
    }
    ((best_mv.0 as i32) << 8) | (best_mv.1 as i32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_back_rank_mate_in_one() {
        let mut b = [0i8; 90];
        b[idx(3, 0)] = -K;
        b[idx(8, 5)] = -P; // Han has a safe legal move unless checkmated
        b[idx(4, 8)] = K;
        b[idx(4, 2)] = R;
        b[idx(2, 1)] = P;
        b[idx(0, 1)] = R;
        let mv = choose_move(&b, 1, 2, 19);
        assert_eq!(mv, ((idx(0, 1) as i32) << 8) | (idx(0, 0) as i32));
    }
}
