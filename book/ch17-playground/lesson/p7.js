// p7 (17.3): yield_now, starving, await points. Not yet: timeout (p8), streams.
const r = String.raw;
module.exports = {
  id: 'p7', brown: '17.3', title: 'yield_now: only an await point lets others run',
  focus: 'A future gives up its turn only at an .await. A block with no .await runs to its end and starves the others. trpl::yield_now().await hands the turn back on purpose.',
  hook: {
    id: 'h1', expect: { stdout: 'a1\na2\nb1\nb2\n' },
    code: r`use std::thread;
use std::time::Duration;

fn main() {
    trpl::run(async {
        let a = async {
            for i in 1..=2 {
                println!("a{}", i);
                thread::sleep(Duration::from_millis(30));
            }
        };
        let b = async {
            for i in 1..=2 {
                println!("b{}", i);
                thread::sleep(Duration::from_millis(30));
            }
        };

        trpl::join!(a, b);
    });
}
`,
    ask: 'Both blocks run together under `join!`, and each one waits 30 ms between its lines with `thread::sleep`. You might expect a1, b1, a2, b2. What is printed instead? Why did `b` have to wait until `a` was completely done?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'a1\nb1\na2\nb2\n' },
      code: r`fn main() {
    trpl::run(async {
        let a = async {
            for i in 1..=2 {
                println!("a{}", i);
                trpl::yield_now().await;
            }
        };
        let b = async {
            for i in 1..=2 {
                println!("b{}", i);
                trpl::yield_now().await;
            }
        };

        trpl::join!(a, b);
    });
}
`,
      read: [
        'A future can only give up its turn at an `.await`. That spot is an [[await point]]. In the hook there was none, so `a` ran to its end before `b` could start.',
        '`trpl::yield_now().await` is an await point that does nothing else: the future steps aside, the next future gets a turn, and the first one comes back right after.',
        'With a yield after every line, the two blocks take turns: a1, then b1, then a2, then b2. The order comes from the order in `join!` and from where the yields are.',
      ],
      words: [
        ['await point', 'A place where a future can pause and give the runtime a chance to run other futures. Every `.await` is one. Code between two await points cannot be interrupted.'],
        ['starve', 'A future starves when another one never reaches an await point: it is ready to run but never gets a turn.'],
        ['yield_now', '`trpl::yield_now().await` is an await point on purpose. It hands the turn to the others and takes it back right after.'],
      ] },
    { id: 'w2', text: true,
      code: `step  turn      the block that runs       prints
1     a         a: first line             a1
2     a         a: yield_now.await        (a steps aside)
3     b         b: first line             b1
4     b         b: yield_now.await        (b steps aside)
5     a         a: second line            a2
6     a         a: yield_now.await        (a steps aside, then is done)
7     b         b: second line            b2

fixed:      a1 b1 a2 b2  (join! gives a turn to a, then b, then a again, and so on)
not fixed:  nothing, as long as both blocks have the same yields
`,
      read: [
        'The "turn" column says who runs. A turn lasts from one await point to the next one.',
        'Remove the two `yield_now` lines and steps 2, 4 and 6 disappear: `a` keeps the turn until it is done, which is exactly the hook.',
        'The `fixed` row says what is fixed. The order here comes from the code and not from timing, so it is the same on every run.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'a1\nb1\nb2\na2\n' },
      code: r`fn main() {
    trpl::run(async {
        let a = async {
            for i in 1..=2 {
                println!("a{}", i);
                trpl::yield_now().await;
            }
        };
        let b = async {
            for i in 1..=2 {
                println!("b{}", i);
            }
        };

        trpl::join!(a, b);
    });
}
`,
      ask: 'Only `a` yields. What does this program print?',
      options: ['a1, b1, b2, a2', 'a1, b1, a2, b2', 'a1, a2, b1, b2', 'b1, b2, a1, a2'], answer: 0,
      say: '`a` prints a1 and yields, so `b` gets a turn. `b` has no await point: it prints b1 and b2 in the same turn. Then `a` gets its turn back and prints a2. A future that never yields keeps the turn until it is done.',
      twin: {
        id: 'q1t', expect: { stdout: 'x1\nx2\ny1\ny2\n' },
        code: r`fn main() {
    trpl::run(async {
        let x = async {
            for i in 1..=2 {
                println!("x{}", i);
            }
        };
        let y = async {
            for i in 1..=2 {
                println!("y{}", i);
                trpl::yield_now().await;
            }
        };

        trpl::join!(x, y);
    });
}
`,
        ask: 'Only `y` yields. What does this program print?',
        options: ['x1, x2, y1, y2', 'x1, y1, x2, y2', 'y1, x1, x2, y2', 'y1, y2, x1, x2'], answer: 0,
        say: '`x` is first and has no await point, so it prints x1 and x2 in its turn. Then `y` prints y1 and yields. Nobody else is left, so it goes on with y2.' } },
    { id: 'q2', text: true,
      code: `let download = async { wait for the network (an .await) };
let crunch   = async { loop over a billion numbers, no .await };

trpl::join!(crunch, download);`,
      ask: 'What is the problem with `crunch`?',
      options: ['It never reaches an await point, so `download` cannot get a turn until it ends', 'It is slow, so the runtime kills it', 'join! only allows one future that waits', 'The loop makes `download` run twice'], answer: 0,
      say: 'Only an `.await` lets the runtime switch to another future. `crunch` has none, so once it has the turn it keeps it until the loop is over, and `download` starves. A `yield_now().await` inside the loop would let `download` run now and then.' },
  ],
  rules: [
    'A future gives up its turn only at an [[await point]]: an `.await`. Code between two await points is never interrupted.',
    'A future with no await point runs to its end before the others get a turn. The others [[starve]].',
    '`trpl::yield_now().await` is an await point on purpose: others get a turn, then the future goes on.',
    '`yield_now()` without `.await` does nothing, like any future that is never awaited.',
  ],
  codes: [],
  bug: {
    id: 'b1', title: 'Blocks that never take turns', expect: { stdout: 'left 1\nleft 2\nright 1\nright 2\n' },
    wantOut: 'left 1\nright 1\nleft 2\nright 2\n',
    brief: 'The program builds and runs, but the lines do not take turns. Read what it prints, then pick the fix.',
    code: r`fn main() {
    trpl::run(async {
        let left = async {
            for i in 1..=2 {
                println!("left {}", i);
            }
        };
        let right = async {
            for i in 1..=2 {
                println!("right {}", i);
            }
        };

        trpl::join!(left, right);
    });
}
`,
    options: [
      { label: 'Write `trpl::yield_now();` after each `println!` in both blocks', patch: [['println!("left {}", i);', 'println!("left {}", i);\n                trpl::yield_now();'], ['println!("right {}", i);', 'println!("right {}", i);\n                trpl::yield_now();']],
        why: '`yield_now()` creates a future, and a future does nothing until it is awaited. Without `.await` there is still no await point, so nothing changes.' },
      { label: 'Swap the two futures: `trpl::join!(right, left)`', patch: [['trpl::join!(left, right);', 'trpl::join!(right, left);']],
        why: 'That only changes who goes first. The first block still runs to its end before the second gets a turn, so you get right 1, right 2, left 1, left 2.' },
      { label: 'Write `trpl::yield_now().await;` after each `println!` in both blocks', patch: [['println!("left {}", i);', 'println!("left {}", i);\n                trpl::yield_now().await;'], ['println!("right {}", i);', 'println!("right {}", i);\n                trpl::yield_now().await;']], expect: { stdout: 'left 1\nright 1\nleft 2\nright 2\n' }, correct: true,
        why: 'Each [[`yield_now().await`]] is an await point. After a line, the block steps aside and the other block gets its turn. The blocks now take turns, one line each.' },
      { label: 'Use `trpl::join_all` instead of `join!`', patch: [['trpl::join!(left, right);', 'trpl::join_all(vec![left, right]).await;']],
        why: '`join_all` gives turns the same way: only at await points. And the two blocks are different futures, which a `Vec` could not even hold. The blocks still never pause.' },
    ],
  },
  sum: {
    ask: 'In your own words: when can another future run, why can a block with no await starve the others, and what does yield_now do?',
    ref: 'The runtime can only switch from one future to another at an await point, a place where a future pauses at an .await. Code between two await points is never interrupted. So a block with no .await keeps the turn until it is done, and the other futures starve. trpl::yield_now().await is an await point on purpose: it hands the turn to the others and then the same future goes on.',
    points: ['futures can only be switched at an await point (.await)', 'a block with no .await keeps the turn until it ends and the others starve', 'yield_now().await steps aside on purpose so the others get a turn'],
  },
};
