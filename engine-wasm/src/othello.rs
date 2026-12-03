//! Bitboard Othello/Reversi engine (64-bit u64 bitboards, alpha-beta + endgame solver).

const NOT_A: u64 = 0xfefe_fefe_fefe_fefe;
const NOT_H: u64 = 0x7f7f_7f7f_7f7f_7f7f;

const POS_W: [i32; 64] = [
    120, -24,  20,  8,  8,  20, -24, 120,
    -24, -44,  -6, -4, -4,  -6, -44, -24,
     20,  -6,  14,  4,  4,  14,  -6,  20,
      8,  -4,   4,  2,  2,   4,  -4,   8,
      8,  -4,   4,  2,  2,   4,  -4,   8,
     20,  -6,  14,  4,  4,  14,  -6,  20,
    -24, -44,  -6, -4, -4,  -6, -44, -24,
    120, -24,  20,  8,  8,  20, -24, 120,
];

#[inline]
fn legal_mask(me: u64, opp: u64) -> u64 {
    let empty = !(me | opp);
    let mut moves = 0u64;

    // East (+1)
    let mut t = (me & NOT_H) << 1 & opp;
    for _ in 0..5 {
        t |= (t & NOT_H) << 1 & opp;
    }
    moves |= (t & NOT_H) << 1 & empty;

    // West (-1)
    let mut t = (me & NOT_A) >> 1 & opp;
    for _ in 0..5 {
        t |= (t & NOT_A) >> 1 & opp;
    }
    moves |= (t & NOT_A) >> 1 & empty;

    // South (+8)
    let mut t = (me << 8) & opp;
    for _ in 0..5 {
        t |= (t << 8) & opp;
    }
    moves |= (t << 8) & empty;

    // North (-8)
    let mut t = (me >> 8) & opp;
    for _ in 0..5 {
        t |= (t >> 8) & opp;
    }
    moves |= (t >> 8) & empty;

    // SE (+9)
    let mut t = (me & NOT_H) << 9 & opp;
    for _ in 0..5 {
        t |= (t & NOT_H) << 9 & opp;
    }
    moves |= (t & NOT_H) << 9 & empty;

    // SW (+7)
    let mut t = (me & NOT_A) << 7 & opp;
    for _ in 0..5 {
        t |= (t & NOT_A) << 7 & opp;
    }
    moves |= (t & NOT_A) << 7 & empty;

    // NE (-7)
    let mut t = (me & NOT_H) >> 7 & opp;
    for _ in 0..5 {
        t |= (t & NOT_H) >> 7 & opp;
    }
    moves |= (t & NOT_H) >> 7 & empty;

    // NW (-9)
    let mut t = (me & NOT_A) >> 9 & opp;
    for _ in 0..5 {
        t |= (t & NOT_A) >> 9 & opp;
    }
    moves |= (t & NOT_A) >> 9 & empty;

    moves
}

#[inline]
fn flips(sq: u32, me: u64, opp: u64) -> u64 {
    let bit = 1u64 << sq;
    let mut out = 0u64;

    macro_rules! ray {
        ($shift_fn:expr) => {{
            let mut acc = 0u64;
            let mut cur = $shift_fn(bit);
            while (cur & opp) != 0 {
                acc |= cur;
                cur = $shift_fn(cur);
            }
            if (cur & me) != 0 {
                out |= acc;
            }
        }};
    }

    ray!(|b: u64| (b & NOT_H) << 1);
    ray!(|b: u64| (b & NOT_A) >> 1);
    ray!(|b: u64| b << 8);
    ray!(|b: u64| b >> 8);
    ray!(|b: u64| (b & NOT_H) << 9);
    ray!(|b: u64| (b & NOT_A) << 7);
    ray!(|b: u64| (b & NOT_H) >> 7);
    ray!(|b: u64| (b & NOT_A) >> 9);

    out
}

fn evaluate(me: u64, opp: u64) -> i32 {
    let empty = (!(me | opp)).count_ones() as i32;
    let my_cnt = me.count_ones() as i32;
    let opp_cnt = opp.count_ones() as i32;
    if empty == 0 {
        return (my_cnt - opp_cnt) * 500;
    }

    let mut pos = 0i32;
    let mut m = me;
    while m != 0 {
        let sq = m.trailing_zeros() as usize;
        pos += POS_W[sq];
        m &= m - 1;
    }
    let mut o = opp;
    while o != 0 {
        let sq = o.trailing_zeros() as usize;
        pos -= POS_W[sq];
        o &= o - 1;
    }

    let my_mob = legal_mask(me, opp).count_ones() as i32;
    let opp_mob = legal_mask(opp, me).count_ones() as i32;
    let disc_w = if empty <= 14 { 10 } else { 1 };
    pos + (my_mob - opp_mob) * 12 + (my_cnt - opp_cnt) * disc_w
}

fn negamax(me: u64, opp: u64, depth: u8, mut alpha: i32, beta: i32, passed: bool) -> i32 {
    let mask = legal_mask(me, opp);
    if mask == 0 {
        if passed {
            return (me.count_ones() as i32 - opp.count_ones() as i32) * 1000;
        }
        return -negamax(opp, me, depth, -beta, -alpha, true);
    }
    if depth == 0 {
        return evaluate(me, opp);
    }

    let mut moves = [0u32; 36];
    let mut len = 0usize;
    let mut m = mask;
    while m != 0 {
        let sq = m.trailing_zeros();
        moves[len] = sq;
        len += 1;
        m &= m - 1;
    }
    // Insertion sort by positional weight descending for fast alpha-beta cutoffs
    for i in 1..len {
        let key = moves[i];
        let kw = POS_W[key as usize];
        let mut j = i;
        while j > 0 && POS_W[moves[j - 1] as usize] < kw {
            moves[j] = moves[j - 1];
            j -= 1;
        }
        moves[j] = key;
    }

    let mut best = -1_000_000;
    for &sq in &moves[..len] {
        let fl = flips(sq, me, opp);
        let next_me = me | (1u64 << sq) | fl;
        let next_opp = opp & !fl;
        let score = -negamax(next_opp, next_me, depth - 1, -beta, -alpha, false);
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

pub fn choose_move(board: &[i8; 64], side: i8, level: u8, mut seed: u32) -> i32 {
    let mut me = 0u64;
    let mut opp = 0u64;
    for (i, &cell) in board.iter().enumerate() {
        if cell == side {
            me |= 1u64 << i;
        } else if cell == -side {
            opp |= 1u64 << i;
        }
    }

    let mask = legal_mask(me, opp);
    if mask == 0 {
        return -1;
    }

    let mut moves = [0u32; 36];
    let mut len = 0usize;
    let mut m = mask;
    while m != 0 {
        moves[len] = m.trailing_zeros();
        len += 1;
        m &= m - 1;
    }
    if len == 1 {
        return moves[0] as i32;
    }

    let mut next_rand = || -> u32 {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed >> 16
    };

    if level == 0 {
        let mut best_sq = moves[0];
        let mut best_s = -1_000_000;
        for &sq in &moves[..len] {
            let s = POS_W[sq as usize] + (next_rand() % 48) as i32;
            if s > best_s {
                best_s = s;
                best_sq = sq;
            }
        }
        return best_sq as i32;
    }

    let empty = (!(me | opp)).count_ones();
    let depth: u8 = if level == 1 {
        4
    } else if empty <= 10 {
        empty as u8
    } else {
        6
    };

    for i in 1..len {
        let key = moves[i];
        let kw = POS_W[key as usize];
        let mut j = i;
        while j > 0 && POS_W[moves[j - 1] as usize] < kw {
            moves[j] = moves[j - 1];
            j -= 1;
        }
        moves[j] = key;
    }

    let mut best_sq = moves[0];
    let mut best_score = -2_000_000;
    let mut alpha = -2_000_000;

    for &sq in &moves[..len] {
        let fl = flips(sq, me, opp);
        let next_me = me | (1u64 << sq) | fl;
        let next_opp = opp & !fl;
        let raw = -negamax(next_opp, next_me, depth.saturating_sub(1), -2_000_000, -alpha, false);
        let jitter = if level == 1 { (next_rand() % 8) as i32 } else { (next_rand() % 2) as i32 };
        let score = if raw.abs() >= 5000 { raw } else { raw + jitter };
        if score > best_score {
            best_score = score;
            best_sq = sq;
        }
        if raw > alpha {
            alpha = raw;
        }
    }
    best_sq as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_available_corner() {
        let mut b = [0i8; 64];
        b[1] = -1; // (1,0) white
        b[2] = 1;  // (2,0) black -> corner 0 is legal!
        b[3 * 8 + 3] = -1;
        b[3 * 8 + 4] = 1;
        b[4 * 8 + 3] = 1;
        b[4 * 8 + 4] = -1;
        b[5 * 8 + 5] = -1;
        b[5 * 8 + 4] = -1;
        b[4 * 8 + 5] = -1;
        b[6 * 8 + 5] = -1;
        let mv = choose_move(&b, 1, 2, 7);
        assert_eq!(mv, 0);
    }
}
