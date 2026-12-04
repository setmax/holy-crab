// p6 ladder: Mutex in one thread. Every test is single-threaded, so a guard kept alive would show up as a hang (the 10 s limit stops it).
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'get_the_guard', want: '1 passed',
      goal: 'The function should read the number inside the `Mutex`, but it does not compile. Change one line to get the guard.',
      hint: 'What does `m` hold right now: the number or the lock? Which call waits for the lock and gives something you can `*`? What does that call give back?',
      starter: r`use std::sync::Mutex;

fn read(m: &Mutex<i32>) -> i32 {
    let guard = m;
    *guard
}

fn main() {
    let m = Mutex::new(5);
    println!("{}", read(&m));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_value() {
        let m = Mutex::new(5);
        assert_eq!(read(&m), 5);
    }
}
`,
      patch: [['let guard = m;', 'let guard = m.lock().unwrap();']],
    },
    medium: {
      name: 'bump_the_mutex', want: '2 passed',
      goal: 'Write `bump`: add 1 to the number inside the `Mutex`. It must work when it is called twice in a row.',
      hint: 'What do you need to change the number? Must that name be `mut`? When does the lock open again?',
      starter: r`use std::sync::Mutex;

fn bump(m: &Mutex<i32>) {
    todo!()
}

fn main() {
    let m = Mutex::new(0);
    bump(&m);
    println!("{}", *m.lock().unwrap());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn twice_adds_two() {
        let m = Mutex::new(0);
        bump(&m);
        bump(&m);
        assert_eq!(*m.lock().unwrap(), 2);
    }

    #[test]
    fn adds_to_ten() {
        let m = Mutex::new(10);
        bump(&m);
        assert_eq!(*m.lock().unwrap(), 11);
    }
}
`,
      patch: [['todo!()', 'let mut guard = m.lock().unwrap();\n    *guard += 1;']],
    },
    hard: {
      name: 'two_steps', want: '2 passed',
      goal: 'Write `two_steps`: add 5 to the number inside the `Mutex`, then lock again and give back the number. Use a block so the first guard is dropped before the second `lock`.',
      hint: 'What happens if the first guard is still alive when you lock again? Which `{ }` ends the first guard\'s life? Does the second guard need to be `mut`?',
      starter: r`use std::sync::Mutex;

fn two_steps(m: &Mutex<i32>) -> i32 {
    todo!()
}

fn main() {
    let m = Mutex::new(1);
    println!("{}", two_steps(&m));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_five_and_reads() {
        let m = Mutex::new(1);
        assert_eq!(two_steps(&m), 6);
    }

    #[test]
    fn from_zero() {
        let m = Mutex::new(0);
        assert_eq!(two_steps(&m), 5);
    }
}
`,
      patch: [['todo!()', '{\n        let mut guard = m.lock().unwrap();\n        *guard += 5;\n    }\n\n    let guard = m.lock().unwrap();\n    *guard']],
    },
  },
};
