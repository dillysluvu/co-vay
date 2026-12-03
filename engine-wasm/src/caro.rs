const SIZE: usize = 15;
const DIRS: [(i32, i32); 4] = [(1, 0), (0, 1), (1, 1), (1, -1)];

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
    (0..SIZE as i32).contains(&x) && (0..SIZE as i32).contains(&y)
}

#[inline]
fn idx(x: i32, y: i32) -> usize {
    (y as usize) * SIZE + (x as usize)
}

fn is_win_at(board: &[u8; 225], pos: usize, player: u8) -> bool {
    let x = (pos % SIZE) as i32;
    let y = (pos / SIZE) as i32;
    for &(dx, dy) in &DIRS {
        let mut count = 1;
        let mut nx = x - dx;
        let mut ny = y - dy;
        while in_bounds(nx, ny) && board[idx(nx, ny)] == player {
            count += 1;
            nx -= dx;
            ny -= dy;
        }
        nx = x + dx;
        ny = y + dy;
        while in_bounds(nx, ny) && board[idx(nx, ny)] == player {
            count += 1;
            nx += dx;
            ny += dy;
        }
        if count >= 5 {
            return true;
        }
    }
    false
}

fn cell_score(board: &[u8; 225], pos: usize, player: u8) -> i32 {
    let x = (pos % SIZE) as i32;
    let y = (pos / SIZE) as i32;
    let mut total = 0i32;

    for &(dx, dy) in &DIRS {
        let mut count = 1;
        let mut open = 0;

        let mut nx = x - dx;
        let mut ny = y - dy;
        while in_bounds(nx, ny) && board[idx(nx, ny)] == player {
            count += 1;
            nx -= dx;
            ny -= dy;
        }
        if in_bounds(nx, ny) && board[idx(nx, ny)] == 0 {
            open += 1;
        }

        nx = x + dx;
        ny = y + dy;
        while in_bounds(nx, ny) && board[idx(nx, ny)] == player {
            count += 1;
            nx += dx;
            ny += dy;
        }
        if in_bounds(nx, ny) && board[idx(nx, ny)] == 0 {
            open += 1;
        }

        if count >= 5 {
            total += 1_000_000;
            continue;
        }
        total += match (count, open) {
            (4, 2) => 24_000,
            (4, 1) => 2_600,
            (3, 2) => 1_800,
            (3, 1) => 200,
            (2, 2) => 100,
            (2, 1) => 22,
            (1, 2) => 6,
            (1, 1) => 2,
            _ => 0,
        };
    }

    let dist = (x - 7).abs() + (y - 7).abs();
    total += (14 - dist).max(0) * 2;
    total
}

fn nearby_candidates(board: &[u8; 225], radius: i32, out: &mut [usize; 225]) -> usize {
    let mut mask = [false; 225];
    let mut any_stone = false;

    for i in 0..225 {
        if board[i] != 0 {
            any_stone = true;
            let x = (i % SIZE) as i32;
            let y = (i / SIZE) as i32;
            for dy in -radius..=radius {
                for dx in -radius..=radius {
                    let nx = x + dx;
                    let ny = y + dy;
                    if in_bounds(nx, ny) {
                        let k = idx(nx, ny);
                        if board[k] == 0 {
                            mask[k] = true;
                        }
                    }
                }
            }
        }
    }

    if !any_stone {
        let starts = [idx(7, 7), idx(6, 7), idx(8, 7), idx(7, 6), idx(7, 8)];
        for (i, &s) in starts.iter().enumerate() {
            out[i] = s;
        }
        return starts.len();
    }

    let mut len = 0;
    for i in 0..225 {
        if mask[i] {
            out[len] = i;
            len += 1;
        }
    }
    if len == 0 {
        for i in 0..225 {
            if board[i] == 0 {
                out[len] = i;
                len += 1;
            }
        }
    }
    len
}

fn best_immediate_threat(board: &mut [u8; 225], player: u8) -> i32 {
    let mut cands = [0usize; 225];
    let len = nearby_candidates(board, 1, &mut cands);
    let mut best = 0i32;
    for &pos in &cands[..len] {
        board[pos] = player;
        let score = if is_win_at(board, pos, player) {
            10_000_000
        } else {
            cell_score(board, pos, player)
        };
        board[pos] = 0;
        if score > best {
            best = score;
        }
    }
    best
}

pub fn choose_move(initial: &[u8; 225], player: u8, level: u8, seed: u32) -> i32 {
    let mut board = *initial;
    let mut rng = seed;
    let opponent = if player == 1 { 2 } else { 1 };

    let mut cands = [0usize; 225];
    let len = nearby_candidates(&board, 2, &mut cands);
    if len == 0 {
        return -1;
    }

    // 1. Thắng ngay
    for &pos in &cands[..len] {
        board[pos] = player;
        let win = is_win_at(&board, pos, player);
        board[pos] = 0;
        if win {
            return pos as i32;
        }
    }

    // 2. Chặn thua ngay
    for &pos in &cands[..len] {
        board[pos] = opponent;
        let opp_win = is_win_at(&board, pos, opponent);
        board[pos] = 0;
        if opp_win {
            return pos as i32;
        }
    }

    // Mức nhập môn
    if level == 0 {
        let mut stone_count = 0;
        for &cell in &board {
            if cell != 0 {
                stone_count += 1;
            }
        }
        if stone_count == 0 {
            if (next_rand(&mut rng) % 2) == 0 {
                return idx(7, 7) as i32;
            }
            return cands[(next_rand(&mut rng) as usize) % len] as i32;
        }
        if (next_rand(&mut rng) % 100) < 60 {
            return cands[(next_rand(&mut rng) as usize) % len] as i32;
        }
    }

    let mut scored = [(0usize, i32::MIN); 225];
    for i in 0..len {
        let pos = cands[i];
        board[pos] = player;
        let attack = cell_score(&board, pos, player);
        let opp_threat = if level >= 2 {
            best_immediate_threat(&mut board, opponent)
        } else {
            0
        };
        board[pos] = 0;

        let defense = cell_score(&board, pos, opponent);
        let noise = (next_rand(&mut rng) % 12) as i32;
        let total = if level >= 2 {
            attack * 11 / 10 + defense * 12 / 10 - opp_threat / 2 + noise
        } else {
            attack + defense * 11 / 10 + noise
        };
        scored[i] = (pos, total);
    }

    scored[..len].sort_unstable_by(|a, b| b.1.cmp(&a.1));

    if level == 1 && len > 2 && (next_rand(&mut rng) % 100) < 15 {
        let top = len.min(3);
        return scored[(next_rand(&mut rng) as usize) % top].0 as i32;
    }

    scored[0].0 as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_immediate_win() {
        let mut board = [0u8; 225];
        for x in 4..8 {
            board[idx(x, 7)] = 1;
        }
        let m = choose_move(&board, 1, 2, 42);
        assert!(m == idx(3, 7) as i32 || m == idx(8, 7) as i32);
    }

    #[test]
    fn blocks_opponent_four() {
        let mut board = [0u8; 225];
        for x in 4..8 {
            board[idx(x, 7)] = 2;
        }
        board[idx(3, 7)] = 1;
        let m = choose_move(&board, 1, 2, 42);
        assert_eq!(m, idx(8, 7) as i32);
    }
}
