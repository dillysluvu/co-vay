mod caro;
mod checkers;
mod chess;
mod janggi;
mod othello;
mod xiangqi;

use core::ptr::addr_of_mut;

static mut IO_BUF: [u8; 256] = [0; 256];

#[no_mangle]
pub extern "C" fn io_ptr() -> *mut u8 {
    addr_of_mut!(IO_BUF) as *mut u8
}

/// Tìm nước đi tốt nhất cho Caro 15×15.
/// Input: IO_BUF[0..225] là bàn cờ (0 trống, 1 đen, 2 trắng).
/// Output: index 0..224 hoặc -1.
#[no_mangle]
pub extern "C" fn caro_best_move(player: u8, level: u8, seed: u32) -> i32 {
    let board: [u8; 225] = unsafe {
        let mut arr = [0u8; 225];
        arr.copy_from_slice(&IO_BUF[0..225]);
        arr
    };
    caro::choose_move(&board, player, level, seed)
}

/// Tìm nước đi tốt nhất cho Cờ tướng 9×10.
/// Input: IO_BUF[0..90] là bàn cờ dưới dạng i8 cast sang u8:
/// 0 trống; +1..+7 Đỏ (K,A,E,H,R,C,P); -1..-7 Đen.
/// Output: (from << 8) | to, hoặc -1 nếu không có nước đi.
#[no_mangle]
pub extern "C" fn xiangqi_best_move(side: i32, level: u8, seed: u32) -> i32 {
    let board: [i8; 90] = unsafe {
        let mut arr = [0i8; 90];
        for i in 0..90 {
            arr[i] = IO_BUF[i] as i8;
        }
        arr
    };
    xiangqi::choose_move(&board, if side >= 0 { 1 } else { -1 }, level, seed)
}

/// Tìm nước đi tốt nhất cho Cờ vua 8×8.
#[no_mangle]
pub extern "C" fn chess_best_move(
    side: i32,
    castling: u8,
    ep_sq: i32,
    level: u8,
    seed: u32,
) -> i32 {
    let board: [i8; 64] = unsafe {
        let mut arr = [0i8; 64];
        for i in 0..64 {
            arr[i] = IO_BUF[i] as i8;
        }
        arr
    };
    let ep = if (0..64).contains(&ep_sq) { ep_sq as i8 } else { -1 };
    chess::choose_move(&board, if side >= 0 { 1 } else { -1 }, castling, ep, level, seed)
}

/// Tìm nước đi tốt nhất cho Othello 8×8 bằng bitboard u64.
/// Input: IO_BUF[0..64] (0 trống, +1 đen, -1 trắng).
/// Output: index 0..63 hoặc -1 nếu phải bỏ lượt.
#[no_mangle]
pub extern "C" fn othello_best_move(side: i32, level: u8, seed: u32) -> i32 {
    let board: [i8; 64] = unsafe {
        let mut arr = [0i8; 64];
        for i in 0..64 {
            arr[i] = IO_BUF[i] as i8;
        }
        arr
    };
    othello::choose_move(&board, if side >= 0 { 1 } else { -1 }, level, seed)
}

/// Tìm nước đi tốt nhất cho Cờ Đam 8×8.
/// Input: IO_BUF[0..64] (0 trống, +1 đỏ thường, +2 đỏ vua, -1 trắng thường, -2 trắng vua).
/// Output: path_len (2..12) hoặc -1; ghi chuỗi ô path vào IO_BUF[64..64+path_len].
#[no_mangle]
pub extern "C" fn checkers_best_move(side: i32, level: u8, seed: u32) -> i32 {
    let board: [i8; 64] = unsafe {
        let mut arr = [0i8; 64];
        for i in 0..64 {
            arr[i] = IO_BUF[i] as i8;
        }
        arr
    };
    match checkers::choose_move(&board, if side >= 0 { 1 } else { -1 }, level, seed) {
        Some(mv) => {
            unsafe {
                for k in 0..(mv.path_len as usize) {
                    IO_BUF[64 + k] = mv.path[k];
                }
            }
            mv.path_len as i32
        }
        None => -1,
    }
}

/// Tìm nước đi tốt nhất cho Janggi 9×10.
/// Input: IO_BUF[0..90] (0 trống; +1..+7 Cho K,A,E,H,R,C,P; -1..-7 Han).
/// Output: (from << 8) | to, hoặc -1 nếu không có nước đi.
#[no_mangle]
pub extern "C" fn janggi_best_move(side: i32, level: u8, seed: u32) -> i32 {
    let board: [i8; 90] = unsafe {
        let mut arr = [0i8; 90];
        for i in 0..90 {
            arr[i] = IO_BUF[i] as i8;
        }
        arr
    };
    janggi::choose_move(&board, if side >= 0 { 1 } else { -1 }, level, seed)
}
